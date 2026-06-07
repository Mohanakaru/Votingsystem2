import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useToast } from '../../components/common/Toast';
import type { PageSection, SectionType, Candidate } from '../../types';
import {
  DndContext, closestCenter, KeyboardSensor, PointerSensor,
  useSensor, useSensors, type DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove, SortableContext, sortableKeyboardCoordinates,
  useSortable, verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  ArrowLeft, Save, Plus, GripVertical, Trash2, Pencil,
  Image, Type, AlignLeft, Users, Video, Clock, HelpCircle,
  VoteIcon, X, Monitor, ChevronDown, ChevronUp,
} from 'lucide-react';

const SECTION_TYPES: { type: SectionType; label: string; icon: any; description: string; color: string }[] = [
  { type: 'hero_banner',     label: 'Hero Banner',      icon: Image,      description: 'Full-width banner with image',   color: 'bg-purple-100 text-purple-600' },
  { type: 'title',           label: 'Title',            icon: Type,       description: 'Bold section heading',           color: 'bg-blue-100 text-blue-600' },
  { type: 'description',     label: 'Description',      icon: AlignLeft,  description: 'Rich text content block',        color: 'bg-slate-100 text-slate-600' },
  { type: 'candidate_cards', label: 'Candidate Cards',  icon: Users,      description: 'Auto candidate display',         color: 'bg-brand-100 text-brand-600' },
  { type: 'image',           label: 'Image',            icon: Image,      description: 'Image with caption',             color: 'bg-emerald-100 text-emerald-600' },
  { type: 'video',           label: 'Video',            icon: Video,      description: 'Embedded YouTube/Vimeo',         color: 'bg-red-100 text-red-600' },
  { type: 'countdown',       label: 'Countdown Timer',  icon: Clock,      description: 'Live election countdown',        color: 'bg-amber-100 text-amber-600' },
  { type: 'faq',             label: 'FAQ Section',      icon: HelpCircle, description: 'Frequently asked questions',     color: 'bg-indigo-100 text-indigo-600' },
  { type: 'vote_button',     label: 'Vote Button',      icon: VoteIcon,   description: 'Call-to-action vote button',     color: 'bg-green-100 text-green-600' },
];

const DEFAULT_CONTENT: Record<SectionType, Record<string, unknown>> = {
  hero_banner:     { title: '', subtitle: '', image_url: '', overlay: true },
  title:           { text: '' },
  description:     { text: '' },
  candidate_cards: { layout: 'grid' },
  image:           { url: '', caption: '' },
  video:           { url: '', title: '' },
  countdown:       { label: 'Voting Ends In' },
  faq:             { items: [] as { question: string; answer: string }[] },
  vote_button:     { text: 'Cast Your Vote', color: 'brand' },
};

export default function PageBuilder() {
  const { id: electionId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [sections, setSections] = useState<PageSection[]>([]);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showAddPanel, setShowAddPanel] = useState(false);
  const [editingSection, setEditingSection] = useState<string | null>(null);
  const [electionTitle, setElectionTitle] = useState('Election Title');
  const [bannerUrl, setBannerUrl] = useState('');

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  useEffect(() => { loadData(); }, [electionId]);

  const loadData = async () => {
    if (!electionId) return;
    const [sectionsRes, electionRes, candidatesRes] = await Promise.all([
      supabase.from('page_sections').select('*').eq('election_id', electionId).order('section_order', { ascending: true }),
      supabase.from('elections').select('title, banner_url').eq('id', electionId).single(),
      supabase.from('candidates').select('*').eq('election_id', electionId),
    ]);
    if (sectionsRes.data) setSections(sectionsRes.data as PageSection[]);
    if (electionRes.data) {
      setElectionTitle(electionRes.data.title || 'Election Title');
      setBannerUrl(electionRes.data.banner_url || '');
    }
    if (candidatesRes.data) setCandidates(candidatesRes.data as Candidate[]);
    setLoading(false);
  };

  const addSection = async (type: SectionType) => {
    if (!electionId) return;
    const order = sections.length;
    try {
      const { data, error } = await supabase
        .from('page_sections')
        .insert({ election_id: electionId, section_type: type, section_order: order, content: DEFAULT_CONTENT[type] })
        .select().single();
      if (error) throw error;
      if (data) { setSections([...sections, data as PageSection]); setEditingSection(data.id); }
      showToast(`${SECTION_TYPES.find(s => s.type === type)?.label} added`, 'success');
    } catch { showToast('Failed to add section', 'error'); }
    setShowAddPanel(false);
  };

  const updateSectionContent = (sectionId: string, content: Record<string, unknown>) => {
    setSections(sections.map(s => s.id === sectionId ? { ...s, content } : s));
  };

  const deleteSection = async (sectionId: string) => {
    const { error } = await supabase.from('page_sections').delete().eq('id', sectionId);
    if (error) { showToast('Failed to delete section', 'error'); }
    else { setSections(sections.filter(s => s.id !== sectionId)); showToast('Section removed', 'success'); }
  };

  const saveAll = async () => {
    if (!electionId) return;
    setSaving(true);
    try {
      await Promise.all(sections.map((s, i) =>
        supabase.from('page_sections').update({ section_order: i, content: s.content }).eq('id', s.id)
      ));
      showToast('Page saved successfully!', 'success');
    } catch { showToast('Failed to save', 'error'); }
    finally { setSaving(false); }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = sections.findIndex(s => s.id === active.id);
    const newIndex = sections.findIndex(s => s.id === over.id);
    setSections(arrayMove(sections, oldIndex, newIndex));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="w-10 h-10 border-4 border-brand-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-5rem)] flex flex-col animate-fade-in-up">
      {/* Top bar */}
      <div className="flex items-center justify-between mb-4 flex-shrink-0">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(`/admin/elections/${electionId}`)} className="p-2 hover:bg-surface-100 rounded-lg transition-colors">
            <ArrowLeft className="w-5 h-5 text-slate-500" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Page Builder</h1>
            <p className="text-slate-400 text-xs mt-0.5">Design the voter-facing election page</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400 bg-surface-100 px-3 py-1.5 rounded-full border border-surface-200">
            {sections.length} section{sections.length !== 1 ? 's' : ''}
          </span>
          <button onClick={saveAll} disabled={saving} className="btn-primary flex items-center gap-2 !py-2">
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Page'}
          </button>
        </div>
      </div>

      {/* Main two-panel layout */}
      <div className="flex gap-5 flex-1 min-h-0">
        {/* LEFT PANEL — Controls */}
        <div className="w-72 flex-shrink-0 flex flex-col gap-4 overflow-y-auto pr-1">
          {/* Add Section */}
          <div className="card-3d p-4">
            <button
              onClick={() => setShowAddPanel(!showAddPanel)}
              className="w-full flex items-center justify-between gap-2 text-sm font-semibold text-slate-700 hover:text-brand-600 transition-colors"
            >
              <span className="flex items-center gap-2"><Plus className="w-4 h-4 text-brand-500" /> Add Section</span>
              {showAddPanel ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            {showAddPanel && (
              <div className="mt-3 space-y-1.5">
                {SECTION_TYPES.map(st => (
                  <button
                    key={st.type}
                    onClick={() => addSection(st.type)}
                    className="w-full flex items-center gap-3 p-2.5 hover:bg-brand-50 rounded-lg text-left transition-all group"
                  >
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${st.color}`}>
                      <st.icon className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-800 group-hover:text-brand-700">{st.label}</p>
                      <p className="text-xs text-slate-400">{st.description}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Section List */}
          {sections.length > 0 ? (
            <div className="card-3d p-4">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Sections</p>
              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                <SortableContext items={sections.map(s => s.id)} strategy={verticalListSortingStrategy}>
                  <div className="space-y-2">
                    {sections.map((section, i) => (
                      <SortableSection
                        key={section.id}
                        section={section}
                        index={i}
                        isEditing={editingSection === section.id}
                        onEdit={() => setEditingSection(editingSection === section.id ? null : section.id)}
                        onDelete={() => deleteSection(section.id)}
                        onUpdateContent={content => updateSectionContent(section.id, content)}
                      />
                    ))}
                  </div>
                </SortableContext>
              </DndContext>
            </div>
          ) : (
            <div className="card-3d p-6 text-center">
              <div className="w-12 h-12 bg-brand-50 rounded-xl flex items-center justify-center mx-auto mb-3">
                <Plus className="w-6 h-6 text-brand-400" />
              </div>
              <p className="text-sm text-slate-500">Add your first section<br />to start building</p>
            </div>
          )}

          {/* Tips */}
          <div className="card-3d p-4 bg-amber-50 border-amber-200">
            <p className="text-xs font-semibold text-amber-700 mb-2">💡 Tips</p>
            <ul className="text-xs text-amber-600 space-y-1">
              <li>• Drag sections to reorder them</li>
              <li>• Click ✏️ to edit section content</li>
              <li>• Preview updates live as you type</li>
              <li>• Click Save when done</li>
            </ul>
          </div>
        </div>

        {/* RIGHT PANEL — Live Preview */}
        <div className="flex-1 flex flex-col min-h-0">
          <div className="flex items-center gap-2 mb-3 flex-shrink-0">
            <Monitor className="w-4 h-4 text-slate-400" />
            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Live Preview</span>
            <div className="flex-1 h-px bg-surface-200" />
          </div>

          <div className="flex-1 overflow-hidden rounded-2xl border border-surface-300 shadow-elevated bg-white">
            {/* Browser chrome */}
            <div className="bg-surface-100 border-b border-surface-200 px-4 py-2.5 flex items-center gap-3 flex-shrink-0">
              <div className="flex gap-1.5">
                <div className="w-3 h-3 rounded-full bg-red-400" />
                <div className="w-3 h-3 rounded-full bg-amber-400" />
                <div className="w-3 h-3 rounded-full bg-emerald-400" />
              </div>
              <div className="flex-1 bg-white rounded-md px-3 py-1 text-xs text-slate-400 border border-surface-300 truncate">
                voteforge.app/vote/{electionId?.slice(0, 8)}...
              </div>
            </div>

            {/* Voter page preview */}
            <div
              className="overflow-y-auto h-full"
              style={{
                backgroundImage: bannerUrl ? `url('${bannerUrl}')` : undefined,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                backgroundAttachment: 'fixed',
              }}
            >
              {/* Nav bar preview */}
              <div className="sticky top-0 z-10 bg-white/80 backdrop-blur-xl border-b border-white/40 px-6 py-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 bg-gradient-to-br from-brand-500 to-purple-600 rounded-lg flex items-center justify-center">
                    <VoteIcon className="w-4 h-4 text-white" />
                  </div>
                  <span className="text-sm font-bold bg-gradient-to-r from-brand-700 to-purple-700 bg-clip-text text-transparent">VoteForge</span>
                </div>
                <div className="w-24 h-6 bg-surface-200 rounded-full animate-pulse" />
              </div>

              {sections.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-24 px-8 text-center">
                  <div className="w-20 h-20 bg-white/80 backdrop-blur-sm rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-sm border border-surface-200">
                    <Monitor className="w-10 h-10 text-slate-300" />
                  </div>
                  <p className="text-slate-400 text-sm">Your voter page will appear here</p>
                  <p className="text-slate-300 text-xs mt-1">Add sections from the left panel</p>
                </div>
              ) : (
                <div className="pb-12">
                  {sections.map(section => (
                    <SectionPreview key={section.id} section={section} bannerUrl={bannerUrl} electionTitle={electionTitle} candidates={candidates} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Sortable Section Row ─────────────────────────── */
function SortableSection({ section, index, isEditing, onEdit, onDelete, onUpdateContent }: {
  section: PageSection; index: number; isEditing: boolean;
  onEdit: () => void; onDelete: () => void;
  onUpdateContent: (c: Record<string, unknown>) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: section.id });
  const style = { transform: CSS.Transform.toString(transform), transition };
  const typeInfo = SECTION_TYPES.find(t => t.type === section.section_type);

  return (
    <div ref={setNodeRef} style={style} className={`rounded-xl border transition-all ${isDragging ? 'opacity-50 scale-95 border-brand-300 bg-brand-50' : isEditing ? 'border-brand-300 bg-brand-50/40' : 'border-surface-200 bg-white hover:border-surface-300'}`}>
      <div className="flex items-center gap-2 px-3 py-2.5">
        <button {...attributes} {...listeners} className="cursor-grab active:cursor-grabbing text-slate-300 hover:text-slate-400">
          <GripVertical className="w-4 h-4" />
        </button>
        <div className={`w-6 h-6 rounded-md flex items-center justify-center flex-shrink-0 ${typeInfo?.color}`}>
          {typeInfo && <typeInfo.icon className="w-3 h-3" />}
        </div>
        <span className="text-xs font-medium text-slate-700 flex-1 truncate">{typeInfo?.label}</span>
        <span className="text-[10px] text-slate-400">#{index + 1}</span>
        <button onClick={onEdit} className={`p-1 rounded transition-colors ${isEditing ? 'text-brand-600' : 'text-slate-400 hover:text-brand-600'}`}>
          <Pencil className="w-3.5 h-3.5" />
        </button>
        <button onClick={onDelete} className="p-1 rounded text-slate-400 hover:text-red-500 transition-colors">
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {isEditing && (
        <div className="border-t border-brand-100 px-3 pb-3">
          <SectionEditor section={section} onUpdateContent={onUpdateContent} />
        </div>
      )}
    </div>
  );
}

/* ── Section Editor ───────────────────────────────── */
function SectionEditor({ section, onUpdateContent }: { section: PageSection; onUpdateContent: (c: Record<string, unknown>) => void }) {
  const content = section.content;
  const update = (key: string, value: unknown) => onUpdateContent({ ...content, [key]: value });

  const inputCls = 'w-full text-xs border border-surface-200 rounded-lg px-2.5 py-2 focus:outline-none focus:ring-1 focus:ring-brand-400 bg-white text-slate-700 placeholder-slate-300';
  const labelCls = 'block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1';

  switch (section.section_type) {
    case 'hero_banner': return (
      <div className="space-y-2.5 pt-3">
        <div><label className={labelCls}>Title</label><input className={inputCls} value={(content.title as string) || ''} onChange={e => update('title', e.target.value)} placeholder="Election Title" /></div>
        <div><label className={labelCls}>Subtitle</label><input className={inputCls} value={(content.subtitle as string) || ''} onChange={e => update('subtitle', e.target.value)} placeholder="Your voice matters" /></div>
        <div><label className={labelCls}>Banner Image URL</label><input className={inputCls} value={(content.image_url as string) || ''} onChange={e => update('image_url', e.target.value)} placeholder="https://..." /></div>
      </div>
    );
    case 'title': return (
      <div className="pt-3"><label className={labelCls}>Title Text</label><input className={inputCls} value={(content.text as string) || ''} onChange={e => update('text', e.target.value)} placeholder="Section Heading" /></div>
    );
    case 'description': return (
      <div className="pt-3"><label className={labelCls}>Content</label><textarea className={`${inputCls} min-h-[80px] resize-none`} value={(content.text as string) || ''} onChange={e => update('text', e.target.value)} placeholder="Write your description..." /></div>
    );
    case 'candidate_cards': return (
      <div className="pt-3">
        <label className={labelCls}>Layout</label>
        <select className={inputCls} value={(content.layout as string) || 'grid'} onChange={e => update('layout', e.target.value)}>
          <option value="grid">Grid</option><option value="list">List</option>
        </select>
        <p className="text-[10px] text-slate-400 mt-1.5">Candidates are pulled automatically</p>
      </div>
    );
    case 'image': return (
      <div className="space-y-2.5 pt-3">
        <div><label className={labelCls}>Image URL</label><input className={inputCls} value={(content.url as string) || ''} onChange={e => update('url', e.target.value)} placeholder="https://..." /></div>
        <div><label className={labelCls}>Caption</label><input className={inputCls} value={(content.caption as string) || ''} onChange={e => update('caption', e.target.value)} placeholder="Optional caption" /></div>
      </div>
    );
    case 'video': return (
      <div className="space-y-2.5 pt-3">
        <div><label className={labelCls}>YouTube / Vimeo URL</label><input className={inputCls} value={(content.url as string) || ''} onChange={e => update('url', e.target.value)} placeholder="https://youtube.com/..." /></div>
        <div><label className={labelCls}>Title</label><input className={inputCls} value={(content.title as string) || ''} onChange={e => update('title', e.target.value)} placeholder="Video title" /></div>
      </div>
    );
    case 'countdown': return (
      <div className="pt-3">
        <label className={labelCls}>Label</label>
        <input className={inputCls} value={(content.label as string) || ''} onChange={e => update('label', e.target.value)} placeholder="Voting Ends In" />
        <p className="text-[10px] text-slate-400 mt-1.5">Countdown based on election end date</p>
      </div>
    );
    case 'faq': {
      const items = (content.items as { question: string; answer: string }[]) || [];
      return (
        <div className="space-y-2 pt-3">
          {items.map((item, i) => (
            <div key={i} className="bg-surface-50 rounded-lg p-2.5 space-y-1.5 border border-surface-200">
              <div className="flex gap-1.5">
                <input className={`${inputCls} flex-1`} value={item.question} onChange={e => { const n = [...items]; n[i] = { ...n[i], question: e.target.value }; update('items', n); }} placeholder="Question" />
                <button onClick={() => update('items', items.filter((_, idx) => idx !== i))} className="text-slate-400 hover:text-red-500"><X className="w-3.5 h-3.5" /></button>
              </div>
              <textarea className={`${inputCls} min-h-[50px] resize-none`} value={item.answer} onChange={e => { const n = [...items]; n[i] = { ...n[i], answer: e.target.value }; update('items', n); }} placeholder="Answer" />
            </div>
          ))}
          <button onClick={() => update('items', [...items, { question: '', answer: '' }])} className="text-xs text-brand-600 hover:text-brand-700 flex items-center gap-1 font-medium">
            <Plus className="w-3 h-3" /> Add Question
          </button>
        </div>
      );
    }
    case 'vote_button': return (
      <div className="space-y-2.5 pt-3">
        <div><label className={labelCls}>Button Text</label><input className={inputCls} value={(content.text as string) || ''} onChange={e => update('text', e.target.value)} placeholder="Cast Your Vote" /></div>
        <div>
          <label className={labelCls}>Style</label>
          <select className={inputCls} value={(content.color as string) || 'brand'} onChange={e => update('color', e.target.value)}>
            <option value="brand">Purple (Default)</option>
            <option value="emerald">Green</option>
            <option value="blue">Blue</option>
            <option value="amber">Amber</option>
          </select>
        </div>
      </div>
    );
    default: return null;
  }
}

/* ── Section Preview (voter-facing look) ─────────── */
function SectionPreview({ section, bannerUrl, electionTitle, candidates }: { section: PageSection; bannerUrl: string; electionTitle: string; candidates?: Candidate[] }) {
  const content = section.content;
  const glass = bannerUrl ? 'bg-white/75 backdrop-blur-sm' : 'bg-white';

  switch (section.section_type) {
    case 'hero_banner': {
      const img = (content.image_url as string) || bannerUrl;
      return (
        <div className="relative h-64 overflow-hidden">
          {img && <img src={img} alt="" className="absolute inset-0 w-full h-full object-cover" />}
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 p-8">
            <h1 className="text-3xl font-bold text-white drop-shadow-lg">{(content.title as string) || electionTitle}</h1>
            {(content.subtitle as string) && <p className="text-white/80 mt-2 text-lg">{content.subtitle as string}</p>}
          </div>
        </div>
      );
    }
    case 'title':
      return (
        <div className={`${glass} px-8 py-6 text-center`}>
          <h2 className="text-2xl font-bold text-slate-900">{(content.text as string) || <span className="text-slate-300 italic">Section Title</span>}</h2>
        </div>
      );
    case 'description':
      return (
        <div className={`${glass} px-8 py-6`}>
          <p className="text-slate-700 leading-relaxed max-w-2xl mx-auto">{(content.text as string) || <span className="text-slate-300 italic">Description content goes here.</span>}</p>
        </div>
      );
    case 'candidate_cards':
      return (
        <div className={`${glass} px-8 py-6`}>
          {candidates && candidates.length > 0 ? (
            <div className="grid grid-cols-2 gap-3">
              {candidates.map(candidate => (
                <div key={candidate.id} className="border border-surface-200 rounded-xl p-4 bg-white/80 text-left shadow-sm">
                  <div className="flex items-center gap-3 mb-2">
                    {candidate.photo_url ? (
                      <img src={candidate.photo_url} alt={candidate.name} className="w-10 h-10 rounded-lg object-cover" />
                    ) : (
                      <div className="w-10 h-10 bg-gradient-to-br from-brand-100 to-purple-100 rounded-lg flex-shrink-0 flex items-center justify-center">
                        <Users className="w-5 h-5 text-brand-400" />
                      </div>
                    )}
                    <div>
                      <p className="text-sm font-semibold text-slate-800 truncate">{candidate.name}</p>
                      {candidate.position && <p className="text-xs text-brand-600 truncate">{candidate.position}</p>}
                    </div>
                  </div>
                  {candidate.bio && <p className="text-slate-500 text-xs line-clamp-2 leading-relaxed">{candidate.bio}</p>}
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {[1, 2].map(n => (
                <div key={n} className="border border-surface-200 rounded-xl p-4 bg-white/80">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-12 h-12 bg-gradient-to-br from-brand-100 to-purple-100 rounded-lg flex-shrink-0 flex items-center justify-center">
                      <Users className="w-6 h-6 text-brand-400" />
                    </div>
                    <div>
                      <div className="h-3 bg-surface-200 rounded w-20 mb-1.5 animate-pulse" />
                      <div className="h-2 bg-surface-100 rounded w-14 animate-pulse" />
                    </div>
                  </div>
                  <div className="h-2 bg-surface-100 rounded w-full mb-1 animate-pulse" />
                  <div className="h-2 bg-surface-100 rounded w-3/4 animate-pulse" />
                </div>
              ))}
            </div>
          )}
          <p className="text-center text-xs text-slate-400 mt-3">
            {candidates && candidates.length > 0 ? 'Candidates displayed dynamically' : 'Candidate cards will auto-populate'}
          </p>
        </div>
      );
    case 'image':
      return (
        <div className={`${glass} px-8 py-6 text-center`}>
          {(content.url as string)
            ? <img src={content.url as string} alt="" className="max-w-full max-h-60 mx-auto rounded-xl shadow-sm object-cover" />
            : <div className="h-32 bg-surface-100 rounded-xl flex items-center justify-center border-2 border-dashed border-surface-300"><Image className="w-8 h-8 text-slate-300" /></div>
          }
          {(content.caption as string) && <p className="text-slate-500 text-sm mt-3 italic">{content.caption as string}</p>}
        </div>
      );
    case 'video':
      return (
        <div className={`${glass} px-8 py-6`}>
          <div className="max-w-lg mx-auto bg-slate-900 rounded-xl overflow-hidden aspect-video flex items-center justify-center">
            <div className="text-center">
              <div className="w-14 h-14 bg-white/10 rounded-full flex items-center justify-center mx-auto mb-3">
                <Video className="w-7 h-7 text-white/60" />
              </div>
              <p className="text-white/50 text-sm">{(content.title as string) || 'Video preview'}</p>
            </div>
          </div>
        </div>
      );
    case 'countdown':
      return (
        <div className={`${glass} px-8 py-8 text-center`}>
          <p className="text-sm font-medium text-slate-500 mb-5 uppercase tracking-widest">{(content.label as string) || 'Voting Ends In'}</p>
          <div className="flex items-center justify-center gap-4">
            {['Days', 'Hours', 'Mins', 'Secs'].map(unit => (
              <div key={unit} className="text-center">
                <div className="w-16 h-16 bg-gradient-to-br from-brand-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg shadow-brand-200">
                  <span className="text-2xl font-bold text-white">--</span>
                </div>
                <p className="text-xs text-slate-400 mt-2">{unit}</p>
              </div>
            ))}
          </div>
        </div>
      );
    case 'faq': {
      const items = (content.items as { question: string; answer: string }[]) || [];
      return (
        <div className={`${glass} px-8 py-6`}>
          <div className="max-w-2xl mx-auto space-y-3">
            {items.length === 0
              ? <p className="text-slate-300 text-sm text-center italic py-4">FAQ items will appear here</p>
              : items.map((item, i) => (
                  <div key={i} className="border border-surface-200 rounded-xl p-4 bg-white/80">
                    <p className="font-semibold text-slate-800 text-sm">{item.question}</p>
                    <p className="text-slate-500 text-sm mt-1.5">{item.answer}</p>
                  </div>
                ))
            }
          </div>
        </div>
      );
    }
    case 'vote_button': {
      const colorMap: Record<string, string> = {
        brand:   'from-brand-500 to-purple-600 shadow-brand-200',
        emerald: 'from-emerald-500 to-teal-600 shadow-emerald-200',
        blue:    'from-blue-500 to-indigo-600 shadow-blue-200',
        amber:   'from-amber-500 to-orange-600 shadow-amber-200',
      };
      const col = colorMap[(content.color as string)] || colorMap.brand;
      return (
        <div className={`${glass} px-8 py-8 text-center`}>
          <button className={`bg-gradient-to-r ${col} text-white font-bold text-lg px-10 py-4 rounded-2xl shadow-lg flex items-center gap-3 mx-auto transition-transform hover:scale-105`}>
            <VoteIcon className="w-6 h-6" />
            {(content.text as string) || 'Cast Your Vote'}
          </button>
        </div>
      );
    }
    default: return null;
  }
}
