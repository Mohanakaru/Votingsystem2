import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useToast } from '../../components/common/Toast';
import type { AllowedVoter } from '../../types';
import { ArrowLeft, Plus, Upload, X, Mail, Trash2, Users } from 'lucide-react';

export default function VoterManager() {
  const { id: electionId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [voters, setVoters] = useState<AllowedVoter[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [newDept, setNewDept] = useState('');
  const [bulkEmails, setBulkEmails] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadVoters();
  }, [electionId]);

  const loadVoters = async () => {
    if (!electionId) return;
    const { data } = await supabase
      .from('allowed_voters')
      .select('*')
      .eq('election_id', electionId)
      .order('email', { ascending: true });
    if (data) setVoters(data as AllowedVoter[]);
    setLoading(false);
  };

  const addSingleVoter = async () => {
    if (!electionId || !newEmail.trim()) return;
    try {
      const { error } = await supabase.from('allowed_voters').insert({
        election_id: electionId,
        email: newEmail.trim().toLowerCase(),
        department: newDept.trim() || null,
      });
      if (error) {
        if (error.code === '23505') {
          showToast('Voter already exists in this election', 'error');
        } else throw error;
      } else {
        showToast('Voter added', 'success');
        setNewEmail('');
        setNewDept('');
        loadVoters();
      }
    } catch (err: any) {
      showToast(err.message || 'Failed to add voter', 'error');
    }
  };

  const addBulkVoters = async () => {
    if (!electionId || !bulkEmails.trim()) return;
    const emails = bulkEmails
      .split(/[\n,;]+/)
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean);
    if (emails.length === 0) return;
    try {
      const records = emails.map((email) => ({ election_id: electionId, email, department: null }));
      const { error } = await supabase.from('allowed_voters').upsert(records, {
        onConflict: 'election_id,email',
      });
      if (error) throw error;
      showToast(`${emails.length} voters added`, 'success');
      setBulkEmails('');
      setShowAddForm(false);
      loadVoters();
    } catch (err: any) {
      showToast(err.message || 'Failed to add voters', 'error');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !electionId) return;
    const text = await file.text();
    const emails = text
      .split(/[\n,;]+/)
      .map((line) => line.trim().toLowerCase())
      .filter((e) => e.includes('@'));
    if (emails.length === 0) {
      showToast('No valid emails found in file', 'error');
      return;
    }
    try {
      const records = emails.map((email) => ({ election_id: electionId, email, department: null }));
      const { error } = await supabase.from('allowed_voters').upsert(records, {
        onConflict: 'election_id,email',
      });
      if (error) throw error;
      showToast(`${emails.length} voters imported`, 'success');
      loadVoters();
    } catch (err: any) {
      showToast(err.message || 'Import failed', 'error');
    }
  };

  const deleteVoter = async (voterId: string) => {
    const { error } = await supabase.from('allowed_voters').delete().eq('id', voterId);
    if (error) showToast('Failed to remove voter', 'error');
    else {
      showToast('Voter removed', 'success');
      setVoters((prev) => prev.filter((v) => v.id !== voterId));
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full animate-spin" />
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
            <h1 className="text-2xl font-bold text-slate-900">Voter Management</h1>
            <p className="text-slate-500 text-sm mt-1">{voters.length} registered voters</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => fileRef.current?.click()} className="btn-secondary flex items-center gap-2 text-sm">
            <Upload className="w-4 h-4" /> Import CSV
          </button>
          <input ref={fileRef} type="file" accept=".csv,.txt" className="hidden" onChange={handleFileUpload} />
          <button onClick={() => setShowAddForm(true)} className="btn-primary flex items-center gap-2">
            <Plus className="w-4 h-4" /> Add Voters
          </button>
        </div>
      </div>

      {/* Quick add */}
      <div className="card-3d p-4 bg-white border border-surface-200">
        <div className="flex gap-3">
          <input
            type="email"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            className="input-field flex-1"
            placeholder="voter@email.com"
            onKeyDown={(e) => e.key === 'Enter' && addSingleVoter()}
          />
          <input
            type="text"
            value={newDept}
            onChange={(e) => setNewDept(e.target.value)}
            className="input-field w-48"
            placeholder="Department (optional)"
          />
          <button onClick={addSingleVoter} className="btn-primary !px-4">
            Add
          </button>
        </div>
      </div>

      {/* Bulk add modal */}
      {showAddForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-white border border-surface-300 rounded-2xl p-6 mx-4 shadow-elevated animate-scale-in">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-slate-900">Add Voters in Bulk</h2>
              <button onClick={() => setShowAddForm(false)} className="p-1.5 hover:bg-surface-50 rounded-lg transition-colors">
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <p className="text-slate-500 text-sm mb-3">Enter one email per line or comma-separated</p>
            <textarea
              value={bulkEmails}
              onChange={(e) => setBulkEmails(e.target.value)}
              className="input-field min-h-[200px] font-mono text-sm"
              placeholder="john@college.edu&#10;jane@college.edu&#10;bob@college.edu"
            />
            <div className="flex justify-end gap-3 mt-4">
              <button onClick={() => setShowAddForm(false)} className="btn-secondary">Cancel</button>
              <button onClick={addBulkVoters} className="btn-primary">Add All</button>
            </div>
          </div>
        </div>
      )}

      {/* Voter list */}
      {voters.length === 0 ? (
        <div className="card-3d p-12 text-center bg-white border border-surface-200">
          <Users className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-slate-800 mb-2">No voters registered</h3>
          <p className="text-slate-500 text-sm">Add voters manually or import from a CSV file</p>
        </div>
      ) : (
        <div className="card-3d overflow-hidden bg-white border border-surface-200">
          <table className="w-full">
            <thead>
              <tr className="border-b border-surface-200 bg-surface-50">
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Email</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Department</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Added</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-slate-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody>
              {voters.map((v) => (
                <tr key={v.id} className="border-b border-surface-100 hover:bg-surface-50 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Mail className="w-4 h-4 text-brand-400" />
                      <span className="text-sm text-slate-700">{v.email}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm text-slate-500">{v.department || '-'}</td>
                  <td className="px-4 py-3 text-sm text-slate-400">{new Date(v.created_at).toLocaleDateString()}</td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => deleteVoter(v.id)} className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
