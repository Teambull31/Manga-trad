import { ipcMain, dialog } from 'electron'
import fs from 'fs'
import path from 'path'
import os from 'os'
import AdmZip from 'adm-zip'

const PROJECTS_DIR = path.join(os.homedir(), 'MangaTrad', 'projects')

export function registerFileHandlers() {
  ipcMain.handle('file:open', async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openFile', 'multiSelections'],
      filters: [
        { name: 'Images & Archives', extensions: ['jpg', 'jpeg', 'png', 'cbz', 'cbr', 'pdf'] }
      ]
    })
    if (result.canceled) return []
    return result.filePaths
  })

  ipcMain.handle('file:getProjectsDir', () => {
    return PROJECTS_DIR
  })

  ipcMain.handle('file:createProject', async (_event, { name, filePaths }) => {
    const projectDir = path.join(PROJECTS_DIR, name)
    const originalsDir = path.join(projectDir, 'originals')
    const processedDir = path.join(projectDir, 'processed')
    const cacheDir = path.join(projectDir, 'cache')

    fs.mkdirSync(originalsDir, { recursive: true })
    fs.mkdirSync(processedDir, { recursive: true })
    fs.mkdirSync(cacheDir, { recursive: true })

    const pages = []
    let pageCounter = 1

    for (const filePath of filePaths) {
      const ext = path.extname(filePath).toLowerCase()

      if (ext === '.jpg' || ext === '.jpeg' || ext === '.png') {
        const pageName = `page_${String(pageCounter).padStart(3, '0')}${ext}`
        const destPath = path.join(originalsDir, pageName)
        fs.copyFileSync(filePath, destPath)
        pages.push({ id: pageName, originalPath: destPath })
        pageCounter++
      } else if (ext === '.cbz') {
        const zip = new AdmZip(filePath)
        const entries = zip.getEntries()
          .filter((e) => !e.isDirectory && /\.(jpg|jpeg|png)$/i.test(e.entryName))
          .sort((a, b) => a.entryName.localeCompare(b.entryName))

        for (const entry of entries) {
          const entryExt = path.extname(entry.entryName).toLowerCase()
          const pageName = `page_${String(pageCounter).padStart(3, '0')}${entryExt}`
          const destPath = path.join(originalsDir, pageName)
          fs.writeFileSync(destPath, entry.getData())
          pages.push({ id: pageName, originalPath: destPath })
          pageCounter++
        }
      } else if (ext === '.cbr' || ext === '.pdf') {
        const pageName = `archive_${String(pageCounter).padStart(3, '0')}${ext}`
        const destPath = path.join(originalsDir, pageName)
        fs.copyFileSync(filePath, destPath)
        pages.push({ id: pageName, originalPath: destPath })
        pageCounter++
      }
    }

    return { projectPath: projectDir, pages }
  })

  ipcMain.handle('file:saveProject', async (_event, { projectPath, projectData }) => {
    const jsonPath = path.join(projectPath, 'project.json')
    fs.writeFileSync(jsonPath, JSON.stringify(projectData, null, 2), 'utf-8')
    return true
  })

  ipcMain.handle('file:loadProject', async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openFile'],
      filters: [
        { name: 'Projet MangaTrad', extensions: ['json'] }
      ],
      defaultPath: PROJECTS_DIR
    })
    if (result.canceled || result.filePaths.length === 0) return null

    const jsonPath = result.filePaths[0]
    const data = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'))
    return data
  })

  ipcMain.handle('file:readImageAsBase64', async (_event, imagePath) => {
    const buffer = fs.readFileSync(imagePath)
    return buffer.toString('base64')
  })

  ipcMain.handle('file:exportCbz', async (_event, { projectPath, pages }) => {
    const result = await dialog.showSaveDialog({
      defaultPath: path.join(os.homedir(), 'MangaTrad'),
      filters: [{ name: 'Comic Book Archive', extensions: ['cbz'] }]
    })
    if (result.canceled) return null

    const zip = new AdmZip()

    for (let i = 0; i < pages.length; i++) {
      const page = pages[i]
      if (!page.translated_b64) continue
      const buffer = Buffer.from(page.translated_b64, 'base64')
      const pageName = `page_${String(i + 1).padStart(3, '0')}.png`
      zip.addFile(pageName, buffer)
    }

    zip.writeZip(result.filePath)
    return result.filePath
  })

  ipcMain.handle('file:exportPng', async (_event, { projectPath, pages }) => {
    const result = await dialog.showOpenDialog({
      properties: ['openDirectory', 'createDirectory'],
      defaultPath: path.join(projectPath, 'processed')
    })
    if (result.canceled || result.filePaths.length === 0) return null

    const outDir = result.filePaths[0]

    for (let i = 0; i < pages.length; i++) {
      const page = pages[i]
      if (!page.translated_b64) continue
      const buffer = Buffer.from(page.translated_b64, 'base64')
      const pageName = `page_${String(i + 1).padStart(3, '0')}.png`
      fs.writeFileSync(path.join(outDir, pageName), buffer)
    }

    return outDir
  })

  const settingsPath = path.join(os.homedir(), 'MangaTrad', 'settings.json')

  ipcMain.handle('file:getSettings', () => {
    const defaults = { enginePort: 8742, deeplKey: '', defaultFont: 'animeace' }
    try {
      if (fs.existsSync(settingsPath)) {
        const data = JSON.parse(fs.readFileSync(settingsPath, 'utf-8'))
        return { ...defaults, ...data }
      }
    } catch {
      // Fichier corrompu, retour aux defaults
    }
    return defaults
  })

  ipcMain.handle('file:saveSettings', (_event, settings) => {
    const dir = path.dirname(settingsPath)
    fs.mkdirSync(dir, { recursive: true })
    fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2), 'utf-8')
    return true
  })

  ipcMain.handle('file:showSaveDialog', async (_event, options) => {
    const result = await dialog.showSaveDialog(options)
    if (result.canceled) return null
    return result.filePath
  })
}
