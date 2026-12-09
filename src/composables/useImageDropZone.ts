import { ref } from 'vue'
import { extractImageFiles, hasDraggedFiles, readImageFileAsDataUrl } from '@/utils/imageFile'

export interface DroppedImage {
  file: File
  src: string
}

export interface UseImageDropZoneOptions {
  multiple?: boolean
  disabled?: () => boolean
  onDropImages: (images: DroppedImage[], event: DragEvent) => void | Promise<void>
  onDragOver?: (event: DragEvent) => void
  onDragLeave?: (event: DragEvent) => void
  onInvalidFiles?: (event: DragEvent) => void
}

/**
 * Reusable HTML5 drag-and-drop composable for image upload surfaces.
 * Handles child-element dragleave flicker suppression and DataURL conversion.
 */
export function useImageDropZone(options: UseImageDropZoneOptions) {
  const isDragging = ref(false)

  function isPointerStillInside(e: DragEvent): boolean {
    const currentTarget = e.currentTarget as HTMLElement | null
    const related = e.relatedTarget
    return !!(currentTarget && related instanceof Node && currentTarget.contains(related))
  }

  function handleDragEnter(e: DragEvent) {
    if (options.disabled?.() || !hasDraggedFiles(e)) return
    e.preventDefault()
    e.stopPropagation()
    isDragging.value = true
    options.onDragOver?.(e)
  }

  function handleDragOver(e: DragEvent) {
    if (options.disabled?.() || !hasDraggedFiles(e)) return
    e.preventDefault()
    e.stopPropagation()
    if (e.dataTransfer) {
      e.dataTransfer.dropEffect = 'copy'
    }
    isDragging.value = true
    options.onDragOver?.(e)
  }

  function handleDragLeave(e: DragEvent) {
    if (!isDragging.value) return
    e.stopPropagation()
    if (isPointerStillInside(e)) return
    isDragging.value = false
    options.onDragLeave?.(e)
  }

  async function handleDrop(e: DragEvent) {
    if (!hasDraggedFiles(e)) return
    e.preventDefault()
    e.stopPropagation()
    isDragging.value = false
    if (options.disabled?.()) return

    const imageFiles = extractImageFiles(e.dataTransfer?.files)
    if (imageFiles.length === 0) {
      if ((e.dataTransfer?.files?.length || 0) > 0) {
        if (options.onInvalidFiles) {
          options.onInvalidFiles(e)
        } else {
          alert('请拖入图片格式文件（支持 JPG、PNG、WebP、SVG）')
        }
      }
      return
    }

    const targetFiles = options.multiple ? imageFiles : [imageFiles[0]]
    try {
      const images = await Promise.all(
        targetFiles.map(async (file) => ({
          file,
          src: await readImageFileAsDataUrl(file)
        }))
      )
      await options.onDropImages(images, e)
    } catch (err) {
      console.error('Failed to read dropped image:', err)
      alert('读取图片文件失败，请重试')
    }
  }

  const dropEvents = {
    dragenter: handleDragEnter,
    dragover: handleDragOver,
    dragleave: handleDragLeave,
    drop: handleDrop
  }

  return {
    isDragging,
    dropEvents,
    handleDragEnter,
    handleDragOver,
    handleDragLeave,
    handleDrop
  }
}
