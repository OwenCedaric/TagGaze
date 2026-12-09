const IMAGE_EXTENSION_REGEX = /\.(png|jpe?g|webp|gif|svg|bmp|avif|ico)$/i

/**
 * Checks whether a DragEvent carries OS files (ignoring internal DOM/text drags).
 */
export function hasDraggedFiles(e: DragEvent): boolean {
  const types = e.dataTransfer?.types
  return types ? Array.from(types).includes('Files') : false
}

/**
 * Determines whether a File is a supported image by MIME type or filename fallback.
 */
export function isImageFile(file: File): boolean {
  if (file.type) {
    if (file.type.startsWith('image/')) return true
    if (file.type === 'application/octet-stream') {
      return IMAGE_EXTENSION_REGEX.test(file.name)
    }
    return false
  }
  return IMAGE_EXTENSION_REGEX.test(file.name)
}

/**
 * Extracts only valid image File instances from a FileList or File array.
 */
export function extractImageFiles(files: FileList | File[] | null | undefined): File[] {
  if (!files || files.length === 0) return []
  return Array.from(files).filter(isImageFile)
}

/**
 * Reads an image File into a base64 Data URL string.
 */
export function readImageFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (event) => {
      if (typeof event.target?.result === 'string') {
        resolve(event.target.result)
      } else {
        reject(new Error(`Empty result while reading ${file.name}`))
      }
    }
    reader.onerror = () => {
      reject(reader.error || new Error(`Failed to read ${file.name}`))
    }
    reader.readAsDataURL(file)
  })
}

/**
 * Reads selected image files from a file input's change event and resets the input.
 */
export async function readImageFilesFromInput(
  e: Event,
  multiple = false
): Promise<Array<{ file: File; src: string }>> {
  const target = e.target as HTMLInputElement
  const rawFiles = target.files ? Array.from(target.files) : []
  target.value = ''

  const imageFiles = extractImageFiles(rawFiles)
  if (imageFiles.length === 0) return []

  const selected = multiple ? imageFiles : [imageFiles[0]]
  return Promise.all(
    selected.map(async (file) => ({
      file,
      src: await readImageFileAsDataUrl(file)
    }))
  )
}
