import { google, drive_v3 } from 'googleapis'
import type { Project, ProjectFile } from '@/types/project'

const OVERDUE_DAYS = 15
const STATUS_KEYWORDS = ['status', 'brief', 'overview', 'tracker', 'plan', 'scope']

function getAuthClient() {
  if (
    !process.env.GOOGLE_CLIENT_ID ||
    !process.env.GOOGLE_CLIENT_SECRET ||
    !process.env.GOOGLE_REFRESH_TOKEN
  ) {
    throw new Error(
      'Missing Google credentials. Run `npm run setup-auth` to configure access to your Drive.'
    )
  }

  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET
  )
  oauth2Client.setCredentials({
    refresh_token: process.env.GOOGLE_REFRESH_TOKEN,
  })
  return oauth2Client
}

function toProjectFile(f: drive_v3.Schema$File): ProjectFile {
  return {
    id: f.id!,
    name: f.name!,
    mimeType: f.mimeType!,
    modifiedTime: f.modifiedTime!,
    webViewLink: f.webViewLink ?? '#',
  }
}

async function findProjectsFolder(drive: drive_v3.Drive) {
  const res = await drive.files.list({
    q: "name = 'Projects' and mimeType = 'application/vnd.google-apps.folder' and trashed = false",
    fields: 'files(id, name)',
    pageSize: 1,
    orderBy: 'viewedByMeTime desc',
  })
  return res.data.files?.[0] ?? null
}

export async function getProjects(): Promise<{ projects: Project[]; error?: string }> {
  let auth
  try {
    auth = getAuthClient()
  } catch (e) {
    return { projects: [], error: e instanceof Error ? e.message : 'Auth error' }
  }

  const drive = google.drive({ version: 'v3', auth })

  const projectsFolder = await findProjectsFolder(drive)
  if (!projectsFolder) {
    return {
      projects: [],
      error:
        'Could not find a folder named "Projects" in your Google Drive. Make sure the folder exists and is accessible.',
    }
  }

  const foldersRes = await drive.files.list({
    q: `'${projectsFolder.id}' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false`,
    fields: 'files(id, name, modifiedTime)',
    orderBy: 'name',
    pageSize: 100,
  })

  const folders = foldersRes.data.files ?? []

  const projects: Project[] = await Promise.all(
    folders.map(async (folder): Promise<Project> => {
      const filesRes = await drive.files.list({
        q: `'${folder.id}' in parents and trashed = false`,
        fields: 'files(id, name, mimeType, modifiedTime, webViewLink)',
        orderBy: 'modifiedTime desc',
        pageSize: 10,
      })

      const files = filesRes.data.files ?? []
      const lastModified =
        files.find((f) => f.modifiedTime)?.modifiedTime ??
        folder.modifiedTime ??
        new Date().toISOString()

      const daysSince =
        (Date.now() - new Date(lastModified).getTime()) / (1000 * 60 * 60 * 24)

      const statusDoc =
        files.find((f) =>
          STATUS_KEYWORDS.some((kw) => f.name?.toLowerCase().includes(kw))
        ) ?? null

      return {
        id: folder.id!,
        name: folder.name!,
        lastModified,
        isOverdue: daysSince > OVERDUE_DAYS,
        files: files.map(toProjectFile),
        statusDoc: statusDoc ? toProjectFile(statusDoc) : null,
      }
    })
  )

  // Overdue projects first, then sorted by most recent activity
  projects.sort((a, b) => {
    if (a.isOverdue !== b.isOverdue) return a.isOverdue ? -1 : 1
    return new Date(b.lastModified).getTime() - new Date(a.lastModified).getTime()
  })

  return { projects }
}
