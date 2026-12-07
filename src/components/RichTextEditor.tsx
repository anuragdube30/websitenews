import { useEffect } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Link from '@tiptap/extension-link';
import Image from '@tiptap/extension-image';
import Youtube from '@tiptap/extension-youtube';
import Table from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableHeader from '@tiptap/extension-table-header';
import TableCell from '@tiptap/extension-table-cell';
import Placeholder from '@tiptap/extension-placeholder';
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Quote,
  Link as LinkIcon,
  Image as ImageIcon,
  Youtube as YoutubeIcon,
  Table as TableIcon,
  Undo,
  Redo,
} from 'lucide-react';

interface RichTextEditorProps {
  valueHtml: string;
  onChange: (html: string, json: unknown) => void;
  onOpenMediaPicker?: () => void;
  insertImageUrl?: string | null;
  onImageInserted?: () => void;
}

export function RichTextEditor({
  valueHtml,
  onChange,
  onOpenMediaPicker,
  insertImageUrl,
  onImageInserted,
}: RichTextEditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3, 4] },
      }),
      Underline,
      Link.configure({
        openOnClick: false,
        HTMLAttributes: { rel: 'noopener noreferrer', target: '_blank' },
      }),
      Image.configure({
        HTMLAttributes: { class: 'rounded-xl max-w-full h-auto my-4' },
      }),
      Youtube.configure({
        controls: true,
        nocookie: true,
      }),
      Table.configure({ resizable: false }),
      TableRow,
      TableHeader,
      TableCell,
      Placeholder.configure({
        placeholder: 'Write your entertainment story, episode recap, or BTS report here...',
      }),
    ],
    content: valueHtml,
    editorProps: {
      attributes: {
        class:
          'article-prose min-h-[360px] p-4 focus:outline-none bg-white dark:bg-[#0B0B0B] text-neutral-900 dark:text-white rounded-b-xl',
      },
    },
    onUpdate: ({ editor: ed }) => {
      onChange(ed.getHTML(), ed.getJSON());
    },
  });

  // Sync external initial load when editing a different article
  useEffect(() => {
    if (editor && valueHtml !== editor.getHTML() && !editor.isFocused) {
      editor.commands.setContent(valueHtml || '', false);
    }
  }, [valueHtml, editor]);

  // Support inserting selected image from Media Picker
  useEffect(() => {
    if (editor && insertImageUrl) {
      editor.chain().focus().setImage({ src: insertImageUrl }).run();
      onImageInserted?.();
    }
  }, [insertImageUrl, editor, onImageInserted]);

  if (!editor) return null;

  const setLink = () => {
    const prev = editor.getAttributes('link').href || '';
    const url = window.prompt('Enter URL:', prev);
    if (url === null) return;
    if (url.trim() === '') {
      editor.chain().focus().unsetLink().run();
      return;
    }
    editor.chain().focus().setLink({ href: url.trim() }).run();
  };

  const addImageUrl = () => {
    const url = window.prompt('Enter Image URL (or use Media Library button):');
    if (url?.trim()) {
      editor.chain().focus().setImage({ src: url.trim() }).run();
    }
  };

  const addYoutube = () => {
    const url = window.prompt('Enter YouTube Video URL:');
    if (url?.trim()) {
      editor.chain().focus().setYoutubeVideo({ src: url.trim() }).run();
    }
  };

  const ToolbarBtn = ({
    active,
    onClick,
    title,
    children,
  }: {
    active?: boolean;
    onClick: () => void;
    title: string;
    children: React.ReactNode;
  }) => (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={`p-2 rounded-lg text-xs transition-colors cursor-pointer ${
        active
          ? 'bg-[#FFB52E] text-[#0B0B0B]'
          : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-white/10'
      }`}
    >
      {children}
    </button>
  );

  return (
    <div className="rounded-xl border border-neutral-300 dark:border-white/15 overflow-hidden">
      <div className="flex flex-wrap items-center gap-1 p-2 bg-neutral-100 dark:bg-[#1C1C1C] border-b border-neutral-300 dark:border-white/15">
        <ToolbarBtn
          active={editor.isActive('bold')}
          onClick={() => editor.chain().focus().toggleBold().run()}
          title="Bold"
        >
          <Bold className="w-4 h-4" />
        </ToolbarBtn>
        <ToolbarBtn
          active={editor.isActive('italic')}
          onClick={() => editor.chain().focus().toggleItalic().run()}
          title="Italic"
        >
          <Italic className="w-4 h-4" />
        </ToolbarBtn>
        <ToolbarBtn
          active={editor.isActive('underline')}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          title="Underline"
        >
          <UnderlineIcon className="w-4 h-4" />
        </ToolbarBtn>

        <span className="w-px h-5 bg-neutral-300 dark:bg-white/15 mx-1" />

        <ToolbarBtn
          active={editor.isActive('heading', { level: 2 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          title="Heading 2"
        >
          <Heading2 className="w-4 h-4" />
        </ToolbarBtn>
        <ToolbarBtn
          active={editor.isActive('heading', { level: 3 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          title="Heading 3"
        >
          <Heading3 className="w-4 h-4" />
        </ToolbarBtn>

        <span className="w-px h-5 bg-neutral-300 dark:bg-white/15 mx-1" />

        <ToolbarBtn
          active={editor.isActive('bulletList')}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          title="Bullet List"
        >
          <List className="w-4 h-4" />
        </ToolbarBtn>
        <ToolbarBtn
          active={editor.isActive('orderedList')}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          title="Numbered List"
        >
          <ListOrdered className="w-4 h-4" />
        </ToolbarBtn>
        <ToolbarBtn
          active={editor.isActive('blockquote')}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          title="Quote"
        >
          <Quote className="w-4 h-4" />
        </ToolbarBtn>

        <span className="w-px h-5 bg-neutral-300 dark:bg-white/15 mx-1" />

        <ToolbarBtn active={editor.isActive('link')} onClick={setLink} title="Insert Link">
          <LinkIcon className="w-4 h-4" />
        </ToolbarBtn>
        <ToolbarBtn onClick={onOpenMediaPicker || addImageUrl} title="Insert Image">
          <ImageIcon className="w-4 h-4" />
        </ToolbarBtn>
        <ToolbarBtn onClick={addYoutube} title="Embed YouTube Video">
          <YoutubeIcon className="w-4 h-4" />
        </ToolbarBtn>
        <ToolbarBtn
          onClick={() =>
            editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
          }
          title="Insert Table"
        >
          <TableIcon className="w-4 h-4" />
        </ToolbarBtn>

        <span className="w-px h-5 bg-neutral-300 dark:bg-white/15 mx-1" />

        <ToolbarBtn onClick={() => editor.chain().focus().undo().run()} title="Undo">
          <Undo className="w-4 h-4" />
        </ToolbarBtn>
        <ToolbarBtn onClick={() => editor.chain().focus().redo().run()} title="Redo">
          <Redo className="w-4 h-4" />
        </ToolbarBtn>
      </div>

      <EditorContent editor={editor} />
    </div>
  );
}
