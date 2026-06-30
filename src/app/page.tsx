import { getProjects } from '@/lib/google-drive'
import type { Project, ProjectFile } from '@/types/project'

// Never cache — every load fetches fresh data from Drive
export const dynamic = 'force-dynamic'
export const revalidate = 0

function formatRelativeDate(dateStr: string): string {
  const diffDays = Math.floor(
    (Date.now() - new Date(dateStr).getTime()) / (1000 * 60 * 60 * 24)
  )
  if (diffDays === 0) return 'today'
  if (diffDays === 1) return '1 day ago'
  if (diffDays < 30) return `${diffDays} days ago`
  const months = Math.floor(diffDays / 30)
  return months === 1 ? '1 month ago' : `${months} months ago`
}

function getFileIcon(mimeType: string): string {
  if (mimeType.includes('document')) return '📄'
  if (mimeType.includes('spreadsheet')) return '📊'
  if (mimeType.includes('presentation')) return '📑'
  if (mimeType.includes('folder')) return '📁'
  if (mimeType.includes('image')) return '🖼️'
  if (mimeType.includes('pdf')) return '📋'
  return '📎'
}

function StatCard({ value, label, color }: { value: number; label: string; color: string }) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
      <div className={`text-3xl font-bold ${color}`}>{value}</div>
      <div className="text-sm text-slate-500 mt-1">{label}</div>
    </div>
  )
}

function FileRow({ file }: { file: ProjectFile }) {
  return (
    <a
      href={file.webViewLink}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center justify-between text-xs text-slate-600 hover:text-slate-900 group py-0.5"
    >
      <span className="flex items-center gap-1.5 truncate min-w-0">
        <span className="flex-shrink-0">{getFileIcon(file.mimeType)}</span>
        <span className="truncate group-hover:underline">{file.name}</span>
      </span>
      <span className="flex-shrink-0 text-slate-400 ml-3">{formatRelativeDate(file.modifiedTime)}</span>
    </a>
  )
}

function ProjectCard({ project }: { project: Project }) {
  return (
    <div
      className={`bg-white border rounded-xl p-5 shadow-sm flex flex-col gap-3 ${
        project.isOverdue ? 'border-red-200' : 'border-slate-200'
      }`}
    >
      {/* Title + badge */}
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-base font-semibold text-slate-800 leading-snug">{project.name}</h2>
        <span
          className={`flex-shrink-0 px-2 py-0.5 rounded-full text-xs font-medium ${
            project.isOverdue ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'
          }`}
        >
          {project.isOverdue ? '⚠ Overdue' : '● Active'}
        </span>
      </div>

      {/* Last activity */}
      <p className="text-sm text-slate-500">
        Last activity:{' '}
        <span className={`font-medium ${project.isOverdue ? 'text-red-600' : 'text-slate-700'}`}>
          {formatRelativeDate(project.lastModified)}
        </span>
      </p>

      {/* Status doc link */}
      {project.statusDoc && (
        <a
          href={project.statusDoc.webViewLink}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-xs bg-slate-100 hover:bg-slate-200 text-slate-600 px-2.5 py-1 rounded-md transition-colors w-fit"
        >
          {getFileIcon(project.statusDoc.mimeType)} {project.statusDoc.name}
        </a>
      )}

      {/* Recent files */}
      {project.files.length > 0 && (
        <div className="border-t border-slate-100 pt-3 space-y-1.5">
          {project.files.slice(0, 5).map((file) => (
            <FileRow key={file.id} file={file} />
          ))}
        </div>
      )}

      {project.files.length === 0 && (
        <p className="text-xs text-slate-400 italic">No files found in this folder</p>
      )}
    </div>
  )
}

export default async function Dashboard() {
  const fetchedAt = new Date().toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })

  const { projects, error } = await getProjects()

  const activeCount = projects.filter((p) => !p.isOverdue).length
  const overdueCount = projects.filter((p) => p.isOverdue).length

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-slate-900">ValCollective HQ</h1>
            <p className="text-xs text-slate-400 mt-0.5">Projects Dashboard</p>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-slate-400 hidden sm:block">Updated {fetchedAt}</span>
            <a
              href="/"
              className="px-3 py-1.5 text-sm bg-slate-900 text-white rounded-lg hover:bg-slate-700 transition-colors"
            >
              ↻ Refresh
            </a>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Error banner */}
        {error && (
          <div className="mb-8 p-5 bg-red-50 border border-red-200 rounded-xl">
            <p className="font-semibold text-red-800">Could not load projects</p>
            <p className="text-red-700 text-sm mt-1">{error}</p>
            {error.includes('credentials') && (
              <p className="text-red-600 text-sm mt-3">
                Run{' '}
                <code className="bg-red-100 px-1.5 py-0.5 rounded font-mono">
                  npm run setup-auth
                </code>{' '}
                in your terminal to connect Google Drive.
              </p>
            )}
          </div>
        )}

        {/* Stats row */}
        {!error && (
          <div className="grid grid-cols-3 gap-4 mb-8">
            <StatCard value={projects.length} label="Total Projects" color="text-slate-900" />
            <StatCard value={activeCount} label="Active" color="text-green-600" />
            <StatCard value={overdueCount} label={`Overdue (15+ days)`} color="text-red-500" />
          </div>
        )}

        {/* Project grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {projects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>

        {!error && projects.length === 0 && (
          <div className="text-center py-20 text-slate-400">
            <p className="text-5xl mb-4">📁</p>
            <p className="text-lg font-medium">No projects found</p>
            <p className="text-sm mt-2">
              Make sure your Google Drive has a folder called{' '}
              <span className="font-mono bg-slate-100 px-1 rounded">Projects</span> with
              sub-folders inside it.
            </p>
          </div>
        )}
      </main>
    </div>
  )
}
