import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import type { BlockchainBlock, Election } from '../../types';
import { ArrowLeft, Link2, Shield, CheckCircle, XCircle, RefreshCw } from 'lucide-react';
import { sha256 } from '../../lib/utils';

export default function BlockchainViewer() {
  const { id: electionId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [election, setElection] = useState<Election | null>(null);
  const [blocks, setBlocks] = useState<BlockchainBlock[]>([]);
  const [loading, setLoading] = useState(true);
  const [validating, setValidating] = useState(false);
  const [validationResult, setValidationResult] = useState<{
    valid: boolean;
    details: { blockIndex: number; status: 'valid' | 'invalid'; reason?: string }[];
  } | null>(null);

  useEffect(() => {
    loadBlockchain();
  }, [electionId]);

  const loadBlockchain = async () => {
    if (!electionId) return;
    try {
      const { data: electionData } = await supabase
        .from('elections')
        .select('*')
        .eq('id', electionId)
        .single();
      if (electionData) setElection(electionData as Election);

      const { data: blocksData } = await supabase
        .from('blockchain_blocks')
        .select('*')
        .eq('election_id', electionId)
        .order('block_index', { ascending: true });
      if (blocksData) setBlocks(blocksData as BlockchainBlock[]);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const validateChain = async () => {
    setValidating(true);
    setValidationResult(null);
    try {
      const details: { blockIndex: number; status: 'valid' | 'invalid'; reason?: string }[] = [];

      for (let i = 0; i < blocks.length; i++) {
        const block = blocks[i];

        if (i === 0) {
          // Genesis block
          const expectedHash = await sha256(`${electionId}0genesis`);
          if (block.current_hash !== expectedHash) {
            details.push({ blockIndex: block.block_index, status: 'invalid', reason: 'Genesis hash mismatch' });
          } else {
            details.push({ blockIndex: block.block_index, status: 'valid' });
          }
          continue;
        }

        // Check previous hash link
        if (block.previous_hash !== blocks[i - 1].current_hash) {
          details.push({ blockIndex: block.block_index, status: 'invalid', reason: 'Previous hash mismatch - chain broken' });
          continue;
        }

        // Recompute hash
        const dataStr = JSON.stringify({
          election_id: block.election_id,
          vote_id: block.vote_id,
          block_index: block.block_index,
          timestamp: block.timestamp,
          previous_hash: block.previous_hash,
          block_data: block.block_data,
        });
        const computedHash = await sha256(dataStr);

        if (computedHash !== block.current_hash) {
          details.push({ blockIndex: block.block_index, status: 'invalid', reason: 'Hash mismatch - block modified' });
        } else {
          details.push({ blockIndex: block.block_index, status: 'valid' });
        }
      }

      const valid = details.every((d) => d.status === 'valid');
      setValidationResult({ valid, details });
    } finally {
      setValidating(false);
    }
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
            <h1 className="text-2xl font-bold text-slate-900">Blockchain Viewer</h1>
            <p className="text-slate-500 text-sm mt-1">{election?.title} - {blocks.length} blocks</p>
          </div>
        </div>
        <button onClick={validateChain} disabled={validating} className="btn-primary flex items-center gap-2">
          {validating ? (
            <><RefreshCw className="w-4 h-4 animate-spin" /> Validating...</>
          ) : (
            <><Shield className="w-4 h-4" /> Validate Chain</>
          )}
        </button>
      </div>

      {/* Validation result */}
      {validationResult && (
        <div className={`card-3d p-6 border ${validationResult.valid ? 'border-emerald-200' : 'border-red-300'}`}>
          <div className="flex items-center gap-3 mb-4">
            {validationResult.valid ? (
              <CheckCircle className="w-8 h-8 text-emerald-600" />
            ) : (
              <XCircle className="w-8 h-8 text-red-600" />
            )}
            <div>
              <h2 className={`text-xl font-bold ${validationResult.valid ? 'text-emerald-600' : 'text-red-600'}`}>
                {validationResult.valid ? 'Blockchain Valid' : 'Blockchain Invalid'}
              </h2>
              <p className="text-slate-500 text-sm">
                {validationResult.valid
                  ? 'All blocks are properly linked and hashes match'
                  : 'One or more blocks have been modified or the chain is broken'}
              </p>
            </div>
          </div>
          {!validationResult.valid && (
            <div className="space-y-2">
              {validationResult.details
                .filter((d) => d.status === 'invalid')
                .map((d) => (
                  <div key={d.blockIndex} className="flex items-center gap-2 text-sm text-red-600">
                    <XCircle className="w-4 h-4" />
                    Block #{d.blockIndex}: {d.reason}
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {/* Blockchain visualization */}
      <div className="space-y-4">
        {blocks.length === 0 ? (
          <div className="card-3d p-12 text-center">
            <Link2 className="w-12 h-12 text-slate-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-slate-700 mb-2">No blocks yet</h3>
            <p className="text-slate-500 text-sm">Blocks will be created as votes are cast</p>
          </div>
        ) : (
          blocks.map((block, i) => {
            const blockValidation = validationResult?.details.find((d) => d.blockIndex === block.block_index);
            const isValid = blockValidation?.status === 'valid';
            const isGenesis = block.block_index === 0;

            return (
              <div key={block.id} className="relative">
                {i > 0 && (
                  <div className="absolute -top-4 left-8 flex items-center">
                    <div className="w-0.5 h-4 bg-brand-200" />
                    <Link2 className="w-3 h-3 text-brand-300 absolute -left-[5px] top-0" />
                  </div>
                )}
                <div className={`card-3d p-5 ${validationResult ? (isValid ? 'border-emerald-200' : 'border-red-200') : ''}`}>
                  <div className="flex items-start gap-4">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-sm font-bold ${
                      isGenesis ? 'bg-amber-50 text-amber-600 border border-amber-200' : 'bg-brand-50 text-brand-600 border border-brand-200'
                    }`}>
                      {isGenesis ? 'G' : block.block_index}
                    </div>
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex items-center gap-2">
                        <span className="text-slate-900 font-medium">
                          {isGenesis ? 'Genesis Block' : `Block #${block.block_index}`}
                        </span>
                        {validationResult && (
                          isValid ? <CheckCircle className="w-4 h-4 text-emerald-600" /> : <XCircle className="w-4 h-4 text-red-600" />
                        )}
                        {isGenesis && (
                          <span className="px-2 py-0.5 bg-amber-50 border border-amber-200 rounded text-xs text-amber-600">Genesis</span>
                        )}
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                        <div>
                          <span className="text-slate-500">Timestamp:</span>{' '}
                          <span className="text-slate-700">{new Date(block.timestamp).toLocaleString()}</span>
                        </div>
                        <div>
                          <span className="text-slate-500">Vote ID:</span>{' '}
                          <span className="text-slate-700 font-mono">
                            {block.vote_id ? `${block.vote_id.slice(0, 8)}...` : 'Genesis'}
                          </span>
                        </div>
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="text-slate-500 w-24">Previous Hash:</span>
                          <code className="text-slate-500 font-mono text-[10px] break-all">{block.previous_hash}</code>
                        </div>
                        <div className="flex items-center gap-2 text-xs">
                          <span className="text-slate-500 w-24">Current Hash:</span>
                          <code className="text-brand-500/80 font-mono text-[10px] break-all">{block.current_hash}</code>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
