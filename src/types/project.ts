export interface ProjectFile {
  id: string
  name: string
  mimeType: string
  modifiedTime: string
  webViewLink: string
}

export interface Project {
  id: string
  name: string
  lastModified: string
  isOverdue: boolean
  files: ProjectFile[]
  statusDoc: ProjectFile | null
}
