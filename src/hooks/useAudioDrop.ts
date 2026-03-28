import { useEffect, useState } from 'react';
import { isAudioFile, decodeAudioFile } from '../audio/audioProcessor';
import { useAudioStore } from '../store/audioStore';

/**
 * Attaches drag-and-drop handlers to the entire window.
 * Returns whether a drag is currently active over the window.
 */
export function useAudioDrop(): { isDragging: boolean } {
  const [isDragging, setIsDragging] = useState(false);
  const { setAudio, setDecoding, setDecodeError } = useAudioStore();

  useEffect(() => {
    // Track nested drag-enter/leave pairs with a counter so the overlay
    // doesn't flicker when moving between child elements.
    let depth = 0;

    const onDragEnter = (e: DragEvent) => {
      e.preventDefault();
      depth++;
      if (depth === 1) setIsDragging(true);
    };

    const onDragOver = (e: DragEvent) => {
      e.preventDefault();
      // Signal that we accept the drop
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
    };

    const onDragLeave = (e: DragEvent) => {
      e.preventDefault();
      depth--;
      if (depth === 0) setIsDragging(false);
    };

    const onDrop = async (e: DragEvent) => {
      e.preventDefault();
      depth = 0;
      setIsDragging(false);

      const files = Array.from(e.dataTransfer?.files ?? []).filter(isAudioFile);
      if (files.length === 0) return;

      // Use the first audio file dropped
      const file = files[0];
      setDecoding(true);
      try {
        const result = await decodeAudioFile(file);
        setAudio(result);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        setDecodeError(`Failed to decode "${file.name}": ${msg}`);
      }
    };

    window.addEventListener('dragenter', onDragEnter);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('drop', onDrop);

    return () => {
      window.removeEventListener('dragenter', onDragEnter);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onDrop);
    };
  }, [setAudio, setDecoding, setDecodeError]);

  return { isDragging };
}
