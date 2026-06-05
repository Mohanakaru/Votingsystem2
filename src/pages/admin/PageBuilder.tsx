import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useToast } from '../../components/common/Toast';
import type { PageSection, SectionType } from '../../types';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  ArrowLeft,
  Save,
  Plus,
  GripVertical,
  Trash2,
  Pencil,
  Image,
  Type,
  AlignLeft,
  Users,
  Video,
  Clock,
  HelpCircle,
  VoteIcon,
  X,
  Eye,
  Layout,
} from 'lucide-react';

const SECTION_TYPES: { type: SectionType; label: string; icon: any; description: string }[] = [
  { type: 'hero_banner', label: 'Hero Banner', icon: Image, description: 'Full-width banner with title and image' },
  { type: 'title', label: 'Title', icon: Type, description: 'Section heading' },
  { type: 'description', label: 'Description', icon: AlignLeft, description: 'Text content block' },
  { type: 'candidate_cards', label: 'Candidate Cards', icon: Users, description: 'Auto-generated candidate display' },
  { type: 'image', label: 'Image', icon: Image, description: 'Image with optional caption' },
  { type: 'video', label: 'Video', icon: Video, description: 'Embedded video player' },
  { type: 'countdown', label: 'Countdown Timer', icon: Clock, description: 'Election countdown' },
  { type: 'faq', label: 'FAQ Section', icon: HelpCircle, description: 'Frequently asked questions' },
  { type: 'vote_button', label: 'Vote Button', icon: VoteIcon, description: 'Call-to-action vote button' },
];

const DEFAULT_CONTENT: Record<SectionType, Record<string, unknown>> = {
  hero_banner: { title: '', subtitle: '', image_url: '', overlay: true },
  title: { text: '' },
  description: { text: '' },
  candidate_cards: { layout: 'grid' },
  image: { url: '', caption: '' },
  video: { url: '', title: '' },
  countdown: { label: 'Voting Ends In' },
  faq: { items: [] as { question: string; answer: string }[] },
  vote_button: { text: 'Cast Your Vote', color: 'cyan' },
};

export default function PageBuilder() {
  const { id: electionId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [sections, setSections] = useState<PageSection[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showAddPanel, setShowAddPanel] = useState(false);
  const [editingSection, setEditingSection] = useState<string | null>(null);
  const [previewMode, setPreviewMode] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  useEffect(() => {
    loadSections();
  }, [electionId]);

  const loadSections = async () => {
    if (!electionId) return;
    const { data } = await supabase
      .from('page_sections')
      .select('*')
      .eq('election_id', electionId)
      .order('section_order', { ascending: true });
    if (data) setSections(data as PageSection[]);
    setLoading(false);
  };

  const addSection = async (type: SectionType) => {
    if (!electionId) return;
    const order = sections.length;
    try {
      const { data, error } = await supabase
        .from('page_sections')
        .insert({
          election_id: electionId,
          section_type: type,
          section_order: order,
          content: DEFAULT_CONTENT[type],
        })
        .select()
        .single();
      if (error) throw error;
      if (data) {
        setSections([...sections, data as PageSection]);
        setEditingSection(data.id);
      }
      showToast(`${SECTION_TYPES.find((s) => s.type === type)?.label} added`, 'success');
    } catch (err: any) {
      showToast('Failed to add section', 'error');
    }
  };

  const updateSectionContent = async (sectionId: string, content: Record<string, unknown>) => {
    setSections(sections.map((s) => (s.id === sectionId ? { ...s, content } : s)));
  };

  const deleteSection = async (sectionId: string) => {
    const { error } = await supabase.from('page_sections').delete().eq('id', sectionId);
    if (error) {
      showToast('Failed to delete section', 'error');
    } else {
      setSections(sections.filter((s) => s.id !== sectionId));
      showToast('Section removed', 'success');
    }
  };

  const saveAll = async () => {
    if (!electionId) return;
    setSaving(true);
    try {
      const updates = sections.map((s, i) =>
        supabase
          .from('page_sections')
          .update({ section_order: i, content: s.content, updated_at: new Date().toISOString() })
          .eq('id', s.id)
      );
      await Promise.all(updates);
      showToast('Page saved successfully', 'success');
    } catch {
      showToast('Failed to save some sections', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = sections.findIndex((s) => s.id === active.id);
    const newIndex = sections.findIndex((s) => s.id === over.id);
    const reordered = arrayMove(sections, oldIndex, newIndex);
    setSections(reordered);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="w-10 h-10 border-4 border-brand-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate(`/admin/elections/${electionId}`)} className="p-2 hover:bg-surface-50 rounded-lg transition-colors">
            <ArrowLeft className="w-5 h-5 text-slate-500" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Page Builder</h1>
            <p className="text-slate-500 text-sm mt-1">Drag and drop sections to build the voter page</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setPreviewMode(!previewMode)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              previewMode ? 'bg-brand-50 text-brand-600 border border-brand-200' : 'btn-secondary'
            }`}
          >
            <Eye className="w-4 h-4" /> {previewMode ? 'Edit' : 'Preview'}
          </button>
          <button onClick={saveAll} disabled={saving} className="btn-primary flex items-center gap-2">
            <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>

      <div className="flex gap-6">
        {/* Section picker sidebar */}
        {!previewMode && (
          <div className="w-64 flex-shrink-0">
            <div className="sticky top-8">
              <button
                onClick={() => setShowAddPanel(!showAddPanel)}
                className="w-full btn-primary flex items-center justify-center gap-2 mb-4"
              >
                <Plus className="w-4 h-4" /> Add Section
              </button>

              {showAddPanel && (
                <div className="space-y-2 mb-6">
                  {SECTION_TYPES.map((st) => (
                    <button
                      key={st.type}
                      onClick={() => { addSection(st.type); setShowAddPanel(false); }}
                      className="w-full flex items-center gap-3 p-3 bg-surface-50 hover:bg-brand-50 border border-surface-300 hover:border-brand-200 rounded-lg text-left transition-all"
                    >
                      <st.icon className="w-4 h-4 text-brand-600 flex-shrink-0" />
                      <div>
                        <p className="text-sm text-slate-800">{st.label}</p>
                        <p className="text-xs text-slate-400">{st.description}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              <div className="text-xs text-slate-500 space-y-1">
                <p>Drag sections to reorder</p>
                <p>Click edit to modify content</p>
                <p>Click save when done</p>
              </div>
            </div>
          </div>
        )}

        {/* Builder / Preview area */}
        <div className={`flex-1 ${previewMode ? '' : 'min-h-[600px]'}`}>
          {sections.length === 0 ? (
            <div className="card-3d p-16 text-center">
              <Layout className="w-16 h-16 text-slate-500 mx-auto mb-4" />
              <h3 className="text-xl font-medium text-slate-700 mb-2">Build Your Page</h3>
              <p className="text-slate-400 mb-4">Add sections from the sidebar to design the voter experience</p>
            </div>
          ) : previewMode ? (
            <div className="space-y-0">
              {sections.map((section) => (
                <SectionPreview key={section.id} section={section} />
              ))}
            </div>
          ) : (
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
              <SortableContext items={sections.map((s) => s.id)} strategy={verticalListSortingStrategy}>
                <div className="space-y-3">
                  {sections.map((section) => (
                    <SortableSection
                      key={section.id}
                      section={section}
                      isEditing={editingSection === section.id}
                      onEdit={() => setEditingSection(editingSection === section.id ? null : section.id)}
                      onDelete={() => deleteSection(section.id)}
                      onUpdateContent={(content) => updateSectionContent(section.id, content)}
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          )}
        </div>
      </div>
    </div>
  );
}

interface SortableSectionProps {
  section: PageSection;
  isEditing: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onUpdateContent: (content: Record<string, unknown>) => void;
}

function SortableSection({ section, isEditing, onEdit, onDelete, onUpdateContent }: SortableSectionProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: section.id });
  const style = { transform: CSS.Transform.toString(transform), transition };

  const typeInfo = SECTION_TYPES.find((t) => t.type === section.section_type);

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`card-3d p-4 ${isDragging ? 'dnd-dragging' : ''} ${isEditing ? 'border-brand-200' : ''}`}
    >
      <div className="flex items-center gap-3">
        <button {...attributes} {...listeners} className="cursor-grab active:cursor-grabbing p-1 hover:bg-surface-50 rounded">
          <GripVertical className="w-5 h-5 text-slate-400" />
        </button>
        <div className="flex items-center gap-2 flex-1">
          {typeInfo && <typeInfo.icon className="w-4 h-4 text-brand-600" />}
          <span className="text-sm font-medium text-slate-900">{typeInfo?.label}</span>
          <span className="text-xs text-slate-400">#{section.section_order + 1}</span>
        </div>
        <button onClick={onEdit} className={`p-1.5 rounded-lg transition-all ${isEditing ? 'text-brand-600 bg-brand-50' : 'text-slate-500 hover:text-brand-600 hover:bg-surface-50'}`}>
          <Pencil className="w-4 h-4" />
        </button>
        <button onClick={onDelete} className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all">
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {isEditing && (
        <SectionEditor section={section} onUpdateContent={onUpdateContent} />
      )}
    </div>
  );
}

function SectionEditor({ section, onUpdateContent }: { section: PageSection; onUpdateContent: (c: Record<string, unknown>) => void }) {
  const content = section.content;

  const updateField = (key: string, value: unknown) => {
    onUpdateContent({ ...content, [key]: value });
  };

  switch (section.section_type) {
    case 'hero_banner':
      return (
        <div className="mt-4 pt-4 border-t border-surface-200 space-y-3">
          <div>
            <label className="block text-xs text-slate-500 mb-1">Title</label>
            <input value={(content.title as string) || ''} onChange={(e) => updateField('title', e.target.value)} className="input-field text-sm" placeholder="Election Title" />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">Subtitle</label>
            <input value={(content.subtitle as string) || ''} onChange={(e) => updateField('subtitle', e.target.value)} className="input-field text-sm" placeholder="Your voice matters" />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">Image URL</label>
            <input value={(content.image_url as string) || ''} onChange={(e) => updateField('image_url', e.target.value)} className="input-field text-sm" placeholder="https://..." />
          </div>
        </div>
      );
    case 'title':
      return (
        <div className="mt-4 pt-4 border-t border-surface-200 space-y-3">
          <div>
            <label className="block text-xs text-slate-500 mb-1">Title Text</label>
            <input value={(content.text as string) || ''} onChange={(e) => updateField('text', e.target.value)} className="input-field text-sm" placeholder="Section Title" />
          </div>
        </div>
      );
    case 'description':
      return (
        <div className="mt-4 pt-4 border-t border-surface-200 space-y-3">
          <div>
            <label className="block text-xs text-slate-500 mb-1">Content</label>
            <textarea value={(content.text as string) || ''} onChange={(e) => updateField('text', e.target.value)} className="input-field text-sm min-h-[100px]" placeholder="Description text..." />
          </div>
        </div>
      );
    case 'candidate_cards':
      return (
        <div className="mt-4 pt-4 border-t border-surface-200 space-y-3">
          <div>
            <label className="block text-xs text-slate-500 mb-1">Layout</label>
            <select value={(content.layout as string) || 'grid'} onChange={(e) => updateField('layout', e.target.value)} className="input-field text-sm">
              <option value="grid">Grid</option>
              <option value="list">List</option>
            </select>
          </div>
          <p className="text-xs text-slate-500">Candidate data is pulled automatically from the Candidates manager.</p>
        </div>
      );
    case 'image':
      return (
        <div className="mt-4 pt-4 border-t border-surface-200 space-y-3">
          <div>
            <label className="block text-xs text-slate-500 mb-1">Image URL</label>
            <input value={(content.url as string) || ''} onChange={(e) => updateField('url', e.target.value)} className="input-field text-sm" placeholder="https://..." />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">Caption</label>
            <input value={(content.caption as string) || ''} onChange={(e) => updateField('caption', e.target.value)} className="input-field text-sm" placeholder="Image caption" />
          </div>
        </div>
      );
    case 'video':
      return (
        <div className="mt-4 pt-4 border-t border-surface-200 space-y-3">
          <div>
            <label className="block text-xs text-slate-500 mb-1">Video URL (YouTube/Vimeo)</label>
            <input value={(content.url as string) || ''} onChange={(e) => updateField('url', e.target.value)} className="input-field text-sm" placeholder="https://youtube.com/..." />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">Title</label>
            <input value={(content.title as string) || ''} onChange={(e) => updateField('title', e.target.value)} className="input-field text-sm" placeholder="Video title" />
          </div>
        </div>
      );
    case 'countdown':
      return (
        <div className="mt-4 pt-4 border-t border-surface-200 space-y-3">
          <div>
            <label className="block text-xs text-slate-500 mb-1">Label</label>
            <input value={(content.label as string) || ''} onChange={(e) => updateField('label', e.target.value)} className="input-field text-sm" placeholder="Voting Ends In" />
          </div>
          <p className="text-xs text-slate-500">Countdown is based on the election end date.</p>
        </div>
      );
    case 'faq':
      const items = (content.items as { question: string; answer: string }[]) || [];
      return (
        <div className="mt-4 pt-4 border-t border-surface-200 space-y-3">
          {items.map((item, i) => (
            <div key={i} className="space-y-2 p-3 bg-surface-50 border border-surface-200 rounded-lg">
              <div className="flex gap-2">
                <input value={item.question} onChange={(e) => { const newItems = [...items]; newItems[i] = { ...newItems[i], question: e.target.value }; updateField('items', newItems); }} className="input-field text-sm flex-1" placeholder="Question" />
                <button onClick={() => updateField('items', items.filter((_, idx) => idx !== i))} className="p-1.5 text-slate-400 hover:text-red-600"><X className="w-4 h-4" /></button>
              </div>
              <textarea value={item.answer} onChange={(e) => { const newItems = [...items]; newItems[i] = { ...newItems[i], answer: e.target.value }; updateField('items', newItems); }} className="input-field text-sm min-h-[60px]" placeholder="Answer" />
            </div>
          ))}
          <button onClick={() => updateField('items', [...items, { question: '', answer: '' }])} className="btn-secondary text-sm !px-3 !py-1.5 flex items-center gap-1">
            <Plus className="w-3 h-3" /> Add FAQ
          </button>
        </div>
      );
    case 'vote_button':
      return (
        <div className="mt-4 pt-4 border-t border-surface-200 space-y-3">
          <div>
            <label className="block text-xs text-slate-500 mb-1">Button Text</label>
            <input value={(content.text as string) || ''} onChange={(e) => updateField('text', e.target.value)} className="input-field text-sm" placeholder="Cast Your Vote" />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">Color</label>
            <select value={(content.color as string) || 'cyan'} onChange={(e) => updateField('color', e.target.value)} className="input-field text-sm">
              <option value="cyan">Cyan</option>
              <option value="emerald">Green</option>
              <option value="blue">Blue</option>
              <option value="amber">Amber</option>
            </select>
          </div>
        </div>
      );
    default:
      return null;
  }
}

function SectionPreview({ section }: { section: PageSection }) {
  const content = section.content;
  const colorMap: Record<string, string> = {
    cyan: 'bg-cyan-600 hover:bg-cyan-500 shadow-cyan-600/20',
    emerald: 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-600/20',
    blue: 'bg-blue-600 hover:bg-blue-500 shadow-blue-600/20',
    amber: 'bg-amber-600 hover:bg-amber-500 shadow-amber-600/20',
  };

  switch (section.section_type) {
    case 'hero_banner':
      return (
        <div className="relative h-72 bg-surface-100 flex items-center justify-center overflow-hidden rounded-t-xl">
          {(content.image_url as string) && (
            <img src={content.image_url as string} alt="" className="absolute inset-0 w-full h-full object-cover opacity-40" />
          )}
          <div className="relative z-10 text-center px-6">
            <h1 className="text-4xl font-bold text-slate-900 mb-3">{(content.title as string) || 'Election Title'}</h1>
            <p className="text-xl text-slate-700">{(content.subtitle as string) || 'Your voice matters'}</p>
          </div>
        </div>
      );
    case 'title':
      return (
        <div className="p-8 text-center">
          <h2 className="text-2xl font-bold text-slate-900">{(content.text as string) || 'Section Title'}</h2>
        </div>
      );
    case 'description':
      return (
        <div className="p-8 max-w-3xl mx-auto">
          <p className="text-slate-700 leading-relaxed">{(content.text as string) || 'Description content goes here.'}</p>
        </div>
      );
    case 'candidate_cards':
      return (
        <div className="p-8">
          <div className="text-center text-slate-500">Candidate cards will appear here based on added candidates.</div>
        </div>
      );
    case 'image':
      return (
        <div className="p-8 text-center">
          {(content.url as string) && <img src={content.url as string} alt="" className="max-w-full mx-auto rounded-lg mb-3" />}
          {(content.caption as string) && <p className="text-slate-500 text-sm">{content.caption as string}</p>}
        </div>
      );
    case 'video':
      return (
        <div className="p-8 text-center">
          <div className="max-w-2xl mx-auto bg-surface-100 rounded-lg p-8">
            <Video className="w-12 h-12 text-slate-500 mx-auto mb-2" />
            <p className="text-slate-500">{(content.title as string) || 'Video Player'}</p>
          </div>
        </div>
      );
    case 'countdown':
      return (
        <div className="p-8 text-center">
          <p className="text-slate-500 mb-4">{(content.label as string) || 'Voting Ends In'}</p>
          <div className="flex items-center justify-center gap-6">
            {['Days', 'Hours', 'Minutes', 'Seconds'].map((unit) => (
              <div key={unit} className="text-center">
                <div className="text-3xl font-bold text-brand-600">--</div>
                <div className="text-xs text-slate-400 mt-1">{unit}</div>
              </div>
            ))}
          </div>
        </div>
      );
    case 'faq':
      const faqItems = (content.items as { question: string; answer: string }[]) || [];
      return (
        <div className="p-8 max-w-3xl mx-auto space-y-4">
          {faqItems.length === 0 ? (
            <p className="text-slate-400 text-center">No FAQs added yet.</p>
          ) : (
            faqItems.map((item, i) => (
              <div key={i} className="bg-surface-50 rounded-lg p-4 border border-surface-200">
                <p className="text-slate-900 font-medium">{item.question}</p>
                <p className="text-slate-500 text-sm mt-1">{item.answer}</p>
              </div>
            ))
          )}
        </div>
      );
    case 'vote_button':
      const btnColor = colorMap[(content.color as string)] || colorMap.cyan;
      return (
        <div className="p-8 text-center">
          <button className={`px-8 py-3 rounded-lg font-semibold text-white shadow-lg ${btnColor}`}>
            {(content.text as string) || 'Cast Your Vote'}
          </button>
        </div>
      );
    default:
      return null;
  }
}
