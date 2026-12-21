import { useEffect, useRef } from 'react'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Image from '@tiptap/extension-image'
import Placeholder from '@tiptap/extension-placeholder'
import { TaskItem, TaskList } from '@tiptap/extension-list'
import {
  Bold,
  Italic,
  Strikethrough,
  Code,
  FileCode,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  ListChecks,
  Quote,
  Minus,
  Image as ImageIcon,
  Link2,
  Undo2,
  Redo2,
} from 'lucide-react'

import { imageFileToDataUrl } from '../../utils/noteUtils'

function ToolbarButton({ onClick, active, disabled, title, children }) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      disabled={disabled}
      // keep the editor focused while clicking toolbar buttons
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={`rounded-md p-2 transition disabled:opacity-40 ${
        active
          ? 'bg-blue-100 text-blue-700'
          : 'text-slate-600 hover:bg-slate-100'
      }`}
    >
      {children}
    </button>
  )
}

function Divider() {
  return <span className="mx-1 h-5 w-px bg-slate-200" />
}

export default function RichTextEditor({
  initialContent,
  onChange,
  onError,
  placeholder = 'Start writing… paste or drop images straight into your note.',
}) {
  const editorRef = useRef(null)
  const fileInputRef = useRef(null)
  const onErrorRef = useRef(onError)

  useEffect(() => {
    onErrorRef.current = onError
  }, [onError])

  const insertImageFiles = async (files, position) => {
    for (const file of files) {
      try {
        const src = await imageFileToDataUrl(file)
        const editor = editorRef.current

        if (!editor) return

        if (position != null) {
          editor
            .chain()
            .focus()
            .insertContentAt(position, {
              type: 'image',
              attrs: { src, alt: file.name || 'image' },
            })
            .run()
        } else {
          editor
            .chain()
            .focus()
            .setImage({ src, alt: file.name || 'image' })
            .run()
        }
      } catch (error) {
        onErrorRef.current?.(error.message)
      }
    }
  }

  const editor = useEditor({
    extensions: [
      StarterKit,
      Image.configure({
        allowBase64: true,
        resize: {
          enabled: true,
          directions: ['bottom-right', 'bottom-left'],
          minWidth: 80,
          minHeight: 60,
          alwaysPreserveAspectRatio: true,
        },
      }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Placeholder.configure({ placeholder }),
    ],
    content: initialContent || '',
    editorProps: {
      attributes: { class: 'note-editor focus:outline-none' },
      handlePaste: (view, event) => {
        const files = Array.from(event.clipboardData?.files || []).filter(
          (file) => file.type.startsWith('image/')
        )

        if (files.length === 0) return false

        event.preventDefault()
        insertImageFiles(files)
        return true
      },
      handleDrop: (view, event, slice, moved) => {
        if (moved) return false

        const files = Array.from(event.dataTransfer?.files || []).filter(
          (file) => file.type.startsWith('image/')
        )

        if (files.length === 0) return false

        event.preventDefault()

        const coordinates = view.posAtCoords({
          left: event.clientX,
          top: event.clientY,
        })

        insertImageFiles(files, coordinates?.pos)
        return true
      },
    },
    onUpdate: ({ editor: current }) => {
      onChange?.(current.getHTML())
    },
  })

  useEffect(() => {
    editorRef.current = editor
  }, [editor])

  if (!editor) return null

  const setLink = () => {
    const previous = editor.getAttributes('link').href || ''
    const url = window.prompt('Link address (leave empty to remove)', previous)

    if (url === null) return

    if (url.trim() === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run()
      return
    }

    editor
      .chain()
      .focus()
      .extendMarkRange('link')
      .setLink({ href: url.trim() })
      .run()
  }

  const addImageFromUrl = () => {
    const url = window.prompt('Image address (https://…)')

    if (url && url.trim()) {
      editor.chain().focus().setImage({ src: url.trim() }).run()
    }
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center gap-0.5 border-b border-slate-200 bg-slate-50 px-2 py-1.5">
        <ToolbarButton
          title="Undo"
          onClick={() => editor.chain().focus().undo().run()}
          disabled={!editor.can().undo()}
        >
          <Undo2 size={17} />
        </ToolbarButton>
        <ToolbarButton
          title="Redo"
          onClick={() => editor.chain().focus().redo().run()}
          disabled={!editor.can().redo()}
        >
          <Redo2 size={17} />
        </ToolbarButton>

        <Divider />

        <ToolbarButton
          title="Bold"
          active={editor.isActive('bold')}
          onClick={() => editor.chain().focus().toggleBold().run()}
        >
          <Bold size={17} />
        </ToolbarButton>
        <ToolbarButton
          title="Italic"
          active={editor.isActive('italic')}
          onClick={() => editor.chain().focus().toggleItalic().run()}
        >
          <Italic size={17} />
        </ToolbarButton>
        <ToolbarButton
          title="Strikethrough"
          active={editor.isActive('strike')}
          onClick={() => editor.chain().focus().toggleStrike().run()}
        >
          <Strikethrough size={17} />
        </ToolbarButton>
        <ToolbarButton
          title="Inline code"
          active={editor.isActive('code')}
          onClick={() => editor.chain().focus().toggleCode().run()}
        >
          <Code size={17} />
        </ToolbarButton>

        <Divider />

        <ToolbarButton
          title="Heading 1"
          active={editor.isActive('heading', { level: 1 })}
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 1 }).run()
          }
        >
          <Heading1 size={17} />
        </ToolbarButton>
        <ToolbarButton
          title="Heading 2"
          active={editor.isActive('heading', { level: 2 })}
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 2 }).run()
          }
        >
          <Heading2 size={17} />
        </ToolbarButton>
        <ToolbarButton
          title="Heading 3"
          active={editor.isActive('heading', { level: 3 })}
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 3 }).run()
          }
        >
          <Heading3 size={17} />
        </ToolbarButton>

        <Divider />

        <ToolbarButton
          title="Bullet list"
          active={editor.isActive('bulletList')}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        >
          <List size={17} />
        </ToolbarButton>
        <ToolbarButton
          title="Numbered list"
          active={editor.isActive('orderedList')}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        >
          <ListOrdered size={17} />
        </ToolbarButton>
        <ToolbarButton
          title="Checklist"
          active={editor.isActive('taskList')}
          onClick={() => editor.chain().focus().toggleTaskList().run()}
        >
          <ListChecks size={17} />
        </ToolbarButton>
        <ToolbarButton
          title="Quote"
          active={editor.isActive('blockquote')}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
        >
          <Quote size={17} />
        </ToolbarButton>
        <ToolbarButton
          title="Code block"
          active={editor.isActive('codeBlock')}
          onClick={() => editor.chain().focus().toggleCodeBlock().run()}
        >
          <FileCode size={17} />
        </ToolbarButton>
        <ToolbarButton
          title="Divider line"
          onClick={() => editor.chain().focus().setHorizontalRule().run()}
        >
          <Minus size={17} />
        </ToolbarButton>

        <Divider />

        <ToolbarButton
          title="Add image from your computer"
          onClick={() => fileInputRef.current?.click()}
        >
          <ImageIcon size={17} />
        </ToolbarButton>
        <ToolbarButton title="Add image from a web address" onClick={addImageFromUrl}>
          <span className="px-0.5 text-xs font-bold">URL</span>
        </ToolbarButton>
        <ToolbarButton
          title="Link"
          active={editor.isActive('link')}
          onClick={setLink}
        >
          <Link2 size={17} />
        </ToolbarButton>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(event) => {
            insertImageFiles(Array.from(event.target.files || []))
            event.target.value = ''
          }}
        />
      </div>

      <EditorContent editor={editor} />
    </div>
  )
}
