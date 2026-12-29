import { useEffect, useRef } from 'react'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Image from '@tiptap/extension-image'
import { TaskItem, TaskList } from '@tiptap/extension-list'
import { Placeholder } from '@tiptap/extensions'
import { Markdown } from '@tiptap/markdown'
import {
  Bold,
  Code,
  Code2,
  Heading1,
  Heading2,
  ImagePlus,
  Italic,
  List,
  ListChecks,
  ListOrdered,
  Minus,
  Quote,
  Redo2,
  Strikethrough,
  Underline,
  Undo2
} from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

interface TiptapEditorProps {
  taskId: string
  value: string
  onChange: (markdown: string) => void
  placeholder?: string
  borderless?: boolean
}

export function TiptapEditor({
  taskId,
  value,
  onChange,
  placeholder = 'Add description...',
  borderless = false
}: TiptapEditorProps): React.ReactElement {
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lastSavedRef = useRef(value)
  const lastTaskIdRef = useRef(taskId)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const insertImageFile = async (
    file: File,
    insertFn: (url: string, alt: string) => void
  ): Promise<void> => {
    try {
      const buffer = await file.arrayBuffer()
      const saved = await window.api.system.saveAttachment(buffer, file.type || 'image/png')
      insertFn(saved.url, file.name || 'image')
    } catch {
      toast.error('Failed to save pasted image')
    }
  }

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        link: {
          openOnClick: true,
          HTMLAttributes: {
            rel: 'noopener noreferrer nofollow',
            target: '_blank'
          }
        }
      }),
      Image.configure({
        inline: false,
        allowBase64: false
      }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Placeholder.configure({ placeholder }),
      Markdown.configure({
        markedOptions: { gfm: true, breaks: true }
      })
    ],
    content: value || '',
    contentType: 'markdown',
    editorProps: {
      handlePaste: (view, event) => {
        const items = event.clipboardData?.items
        if (!items) return false
        for (const item of Array.from(items)) {
          if (item.type.startsWith('image/')) {
            const file = item.getAsFile()
            if (!file) continue
            event.preventDefault()
            void insertImageFile(file, (url, alt) => {
              const { schema } = view.state
              const imgNode = schema.nodes.image?.create({ src: url, alt })
              if (imgNode) {
                const tr = view.state.tr.replaceSelectionWith(imgNode)
                view.dispatch(tr)
              }
            })
            return true
          }
        }
        return false
      },
      handleDrop: (view, event) => {
        const files = event.dataTransfer?.files
        if (!files || files.length === 0) return false
        const imageFile = Array.from(files).find((f) => f.type.startsWith('image/'))
        if (!imageFile) return false
        event.preventDefault()
        void insertImageFile(imageFile, (url, alt) => {
          const coords = view.posAtCoords({ left: event.clientX, top: event.clientY })
          const { schema } = view.state
          const imgNode = schema.nodes.image?.create({ src: url, alt })
          if (imgNode) {
            const pos = coords?.pos ?? view.state.selection.from
            const tr = view.state.tr.insert(pos, imgNode)
            view.dispatch(tr)
          }
        })
        return true
      }
    },
    onUpdate: ({ editor: ed }) => {
      const md = ed.getMarkdown()
      if (debounceRef.current) clearTimeout(debounceRef.current)
      debounceRef.current = setTimeout(() => {
        if (md !== lastSavedRef.current) {
          lastSavedRef.current = md
          onChangeRef.current(md)
        }
      }, 350)
    },
    onBlur: ({ editor: ed }) => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current)
        debounceRef.current = null
      }
      const md = ed.getMarkdown()
      if (md !== lastSavedRef.current) {
        lastSavedRef.current = md
        onChangeRef.current(md)
      }
    }
  })

  useEffect(() => {
    if (!editor) return
    if (lastTaskIdRef.current !== taskId) {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current)
        debounceRef.current = null
      }
      lastTaskIdRef.current = taskId
      lastSavedRef.current = value
      editor.commands.setContent(value || '', { contentType: 'markdown' })
    }
  }, [editor, taskId, value])

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [])

  if (!editor) return <div className="min-h-[140px]" />

  const btnCls = (active: boolean): string =>
    cn(
      'flex size-8 items-center justify-center rounded-md transition-colors duration-100',
      active
        ? 'bg-active text-ink'
        : 'text-ink-muted hover:bg-hover hover:text-ink'
    )

  const toolbar = (
    <div
      className={cn(
        'flex flex-wrap items-center gap-1',
        borderless
          ? 'pt-3 opacity-75 transition-opacity hover:opacity-100 focus-within:opacity-100'
          : 'border-b border-hairline bg-chrome px-2.5 py-1.5'
      )}
    >
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
        title="Heading 1"
        className={btnCls(editor.isActive('heading', { level: 1 }))}
      >
        <Heading1 className="size-4" strokeWidth={1.6} />
      </button>
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        title="Heading 2"
        className={btnCls(editor.isActive('heading', { level: 2 }))}
      >
        <Heading2 className="size-4" strokeWidth={1.6} />
      </button>

      <span className="mx-1 h-4 w-px bg-hairline" />

      <button
        type="button"
        onClick={() => editor.chain().focus().toggleBold().run()}
        title="Bold (Ctrl+B)"
        className={btnCls(editor.isActive('bold'))}
      >
        <Bold className="size-4" strokeWidth={1.6} />
      </button>
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleItalic().run()}
        title="Italic (Ctrl+I)"
        className={btnCls(editor.isActive('italic'))}
      >
        <Italic className="size-4" strokeWidth={1.6} />
      </button>
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleUnderline().run()}
        title="Underline (Ctrl+U)"
        className={btnCls(editor.isActive('underline'))}
      >
        <Underline className="size-4" strokeWidth={1.6} />
      </button>
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleStrike().run()}
        title="Strikethrough"
        className={btnCls(editor.isActive('strike'))}
      >
        <Strikethrough className="size-4" strokeWidth={1.6} />
      </button>
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleCode().run()}
        title="Inline Code"
        className={btnCls(editor.isActive('code'))}
      >
        <Code className="size-4" strokeWidth={1.6} />
      </button>

      <span className="mx-1 h-4 w-px bg-hairline" />

      <button
        type="button"
        onClick={() => editor.chain().focus().toggleBulletList().run()}
        title="Bullet List"
        className={btnCls(editor.isActive('bulletList'))}
      >
        <List className="size-4" strokeWidth={1.6} />
      </button>
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
        title="Numbered List"
        className={btnCls(editor.isActive('orderedList'))}
      >
        <ListOrdered className="size-4" strokeWidth={1.6} />
      </button>
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleTaskList().run()}
        title="Checklist"
        className={btnCls(editor.isActive('taskList'))}
      >
        <ListChecks className="size-4" strokeWidth={1.6} />
      </button>

      <span className="mx-1 h-4 w-px bg-hairline" />

      <button
        type="button"
        onClick={() => editor.chain().focus().toggleBlockquote().run()}
        title="Blockquote"
        className={btnCls(editor.isActive('blockquote'))}
      >
        <Quote className="size-4" strokeWidth={1.6} />
      </button>
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleCodeBlock().run()}
        title="Code Block"
        className={btnCls(editor.isActive('codeBlock'))}
      >
        <Code2 className="size-4" strokeWidth={1.6} />
      </button>
      <button
        type="button"
        onClick={() => editor.chain().focus().setHorizontalRule().run()}
        title="Divider"
        className={btnCls(false)}
      >
        <Minus className="size-4" strokeWidth={1.6} />
      </button>

      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        title="Attach image (or Ctrl+V screenshot)"
        className={btnCls(false)}
      >
        <ImagePlus className="size-4" strokeWidth={1.6} />
      </button>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) {
            void insertImageFile(file, (url, alt) => {
              editor.chain().focus().setImage({ src: url, alt }).run()
            })
          }
          e.target.value = ''
        }}
      />

      <div className="ml-auto flex items-center gap-1">
        <button
          type="button"
          onClick={() => editor.chain().focus().undo().run()}
          disabled={!editor.can().undo()}
          title="Undo"
          className="flex size-8 items-center justify-center rounded-md text-ink-muted hover:bg-hover hover:text-ink disabled:opacity-30"
        >
          <Undo2 className="size-4" strokeWidth={1.6} />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().redo().run()}
          disabled={!editor.can().redo()}
          title="Redo"
          className="flex size-8 items-center justify-center rounded-md text-ink-muted hover:bg-hover hover:text-ink disabled:opacity-30"
        >
          <Redo2 className="size-4" strokeWidth={1.6} />
        </button>
      </div>
    </div>
  )

  if (borderless) {
    return (
      <div className="space-y-3">
        <div className="trace-editor [&_.ProseMirror]:min-h-[240px] [&_.ProseMirror]:text-[14px]">
          <EditorContent editor={editor} />
        </div>
        {toolbar}
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-md border border-hairline bg-canvas">
      {toolbar}
      <div className="trace-editor px-3.5 py-3">
        <EditorContent editor={editor} />
      </div>
    </div>
  )
}
