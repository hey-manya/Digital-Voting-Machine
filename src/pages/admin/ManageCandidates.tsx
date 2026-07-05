import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import {
  Plus,
  Edit,
  Trash2,
  User,
  Users,
  Calendar,
  ArrowLeft,
  AlertCircle,
  Image,
} from 'lucide-react';
import type { Candidate, Election } from '../../types';

export function ManageCandidates() {
  const { electionId } = useParams<{ electionId: string }>();
  const [elections, setElections] = useState<Election[]>([]);
  const [selectedElection, setSelectedElection] = useState<Election | null>(null);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [editingCandidate, setEditingCandidate] = useState<Candidate | null>(null);
  const [deletingCandidate, setDeletingCandidate] = useState<Candidate | null>(null);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    party_name: '',
    party_symbol: '',
    photo_url: '',
    bio: '',
  });
  const [error, setError] = useState('');

  useEffect(() => {
    fetchElections();
  }, []);

  useEffect(() => {
    if (electionId) {
      fetchCandidates(electionId);
      const election = elections.find(e => e.id === electionId);
      if (election) setSelectedElection(election);
    } else if (elections.length > 0) {
      setSelectedElection(elections[0]);
      fetchCandidates(elections[0].id);
    }
  }, [electionId, elections]);

  const fetchElections = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('elections')
      .select('*')
      .order('created_at', { ascending: false });

    setElections(data as Election[] || []);
    if (data && data.length > 0 && !electionId) {
      setSelectedElection(data[0]);
      fetchCandidates(data[0].id);
    }
    setLoading(false);
  };

  const fetchCandidates = async (electionId: string) => {
    setLoading(true);
    const { data } = await supabase
      .from('candidates')
      .select('*')
      .eq('election_id', electionId)
      .order('name');

    setCandidates(data as Candidate[] || []);
    setLoading(false);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  const resetForm = () => {
    setFormData({
      name: '',
      party_name: '',
      party_symbol: '',
      photo_url: '',
      bio: '',
    });
    setEditingCandidate(null);
    setError('');
  };

  const openCreateModal = () => {
    resetForm();
    setShowModal(true);
  };

  const openEditModal = (candidate: Candidate) => {
    setEditingCandidate(candidate);
    setFormData({
      name: candidate.name,
      party_name: candidate.party_name,
      party_symbol: candidate.party_symbol || '',
      photo_url: candidate.photo_url || '',
      bio: candidate.bio || '',
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedElection) return;

    setError('');
    setSaving(true);

    try {
      if (editingCandidate) {
        const { error: updateError } = await supabase
          .from('candidates')
          .update({
            name: formData.name,
            party_name: formData.party_name,
            party_symbol: formData.party_symbol,
            photo_url: formData.photo_url,
            bio: formData.bio,
          })
          .eq('id', editingCandidate.id);

        if (updateError) throw updateError;
      } else {
        const { error: insertError } = await supabase
          .from('candidates')
          .insert({
            election_id: selectedElection.id,
            name: formData.name,
            party_name: formData.party_name,
            party_symbol: formData.party_symbol,
            photo_url: formData.photo_url,
            bio: formData.bio,
          });

        if (insertError) throw insertError;
      }

      setShowModal(false);
      resetForm();
      fetchCandidates(selectedElection.id);
    } catch (err: any) {
      setError(err.message || 'Failed to save candidate');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingCandidate || !selectedElection) return;

    const { error } = await supabase
      .from('candidates')
      .delete()
      .eq('id', deletingCandidate.id);

    if (!error) {
      setShowDeleteModal(false);
      setDeletingCandidate(null);
      fetchCandidates(selectedElection.id);
    }
  };

  const handleElectionChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const election = elections.find(el => el.id === e.target.value);
    if (election) {
      setSelectedElection(election);
      fetchCandidates(election.id);
    }
  };

  if (loading && elections.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 mb-2">
            <Link to="/admin" className="hover:text-gray-900 dark:hover:text-white">
              Admin
            </Link>
            <span>/</span>
            <span>Candidates</span>
          </div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Manage Candidates
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Add and manage candidates for elections
          </p>
        </div>
        <Button onClick={openCreateModal} disabled={!selectedElection}>
          <Plus className="w-4 h-4 mr-2" />
          Add Candidate
        </Button>
      </div>

      {/* Election Selector */}
      <Card className="mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
              Select Election
            </label>
            <select
              value={selectedElection?.id || ''}
              onChange={handleElectionChange}
              className="w-full px-4 py-2.5 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {elections.map((election) => (
                <option key={election.id} value={election.id}>
                  {election.title}
                </option>
              ))}
            </select>
          </div>
          {selectedElection && (
            <div className="flex items-center gap-4 text-sm text-gray-500 dark:text-gray-400">
              <span className="flex items-center gap-1">
                <Calendar className="w-4 h-4" />
                {new Date(selectedElection.start_time).toLocaleDateString()} - {new Date(selectedElection.end_time).toLocaleDateString()}
              </span>
              <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                selectedElection.status === 'active'
                  ? 'bg-green-100 dark:bg-green-900/50 text-green-700 dark:text-green-300'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
              }`}>
                {selectedElection.status.charAt(0).toUpperCase() + selectedElection.status.slice(1)}
              </span>
            </div>
          )}
        </div>
      </Card>

      {/* Candidates Grid */}
      {loading ? (
        <div className="flex justify-center py-12">
          <LoadingSpinner size="lg" />
        </div>
      ) : candidates.length === 0 ? (
        <Card className="text-center py-12">
          <Users className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            No Candidates
          </h3>
          <p className="text-gray-600 dark:text-gray-400 mb-4">
            Add candidates for this election.
          </p>
          <Button onClick={openCreateModal}>
            <Plus className="w-4 h-4 mr-2" />
            Add Candidate
          </Button>
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {candidates.map((candidate) => (
            <Card key={candidate.id} className="overflow-hidden hover:shadow-lg transition-shadow">
              <div className="text-center p-6">
                <div className="relative w-20 h-20 mx-auto mb-4">
                  {candidate.photo_url ? (
                    <img
                      src={candidate.photo_url}
                      alt={candidate.name}
                      className="w-full h-full rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full rounded-full bg-gradient-to-br from-blue-400 to-indigo-500 flex items-center justify-center text-white text-2xl font-bold">
                      {candidate.name.charAt(0)}
                    </div>
                  )}
                </div>

                <h3 className="font-semibold text-gray-900 dark:text-white mb-1">
                  {candidate.name}
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                  {candidate.party_name}
                </p>

                {candidate.party_symbol && (
                  <span className="inline-block px-3 py-1 bg-gray-100 dark:bg-gray-700 rounded-full text-xs text-gray-600 dark:text-gray-400">
                    {candidate.party_symbol}
                  </span>
                )}

                <div className="flex justify-center gap-2 mt-4">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openEditModal(candidate)}
                  >
                    <Edit className="w-4 h-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setDeletingCandidate(candidate);
                      setShowDeleteModal(true);
                    }}
                  >
                    <Trash2 className="w-4 h-4 text-red-500" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Create/Edit Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false);
          resetForm();
        }}
        title={editingCandidate ? 'Edit Candidate' : 'Add New Candidate'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl text-red-700 dark:text-red-300 flex items-center gap-2">
              <AlertCircle className="w-5 h-5" />
              {error}
            </div>
          )}

          <Input
            label="Candidate Name"
            name="name"
            value={formData.name}
            onChange={handleChange}
            placeholder="John Doe"
            required
          />

          <Input
            label="Party Name"
            name="party_name"
            value={formData.party_name}
            onChange={handleChange}
            placeholder="Democratic Party"
            required
          />

          <Input
            label="Party Symbol"
            name="party_symbol"
            value={formData.party_symbol}
            onChange={handleChange}
            placeholder="🐘"
            helpText="Use emoji or text symbol"
          />

          <Input
            label="Photo URL"
            name="photo_url"
            type="url"
            value={formData.photo_url}
            onChange={handleChange}
            placeholder="https://example.com/photo.jpg"
            helpText="Paste a direct image URL"
          />

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
              Bio
            </label>
            <textarea
              name="bio"
              value={formData.bio}
              onChange={handleChange}
              rows={3}
              placeholder="Brief candidate biography..."
              className="w-full px-4 py-2.5 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-xl text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setShowModal(false);
                resetForm();
              }}
            >
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editingCandidate ? 'Update Candidate' : 'Add Candidate'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setDeletingCandidate(null);
        }}
        title="Delete Candidate"
        size="sm"
      >
        <div className="text-center py-4">
          <div className="inline-flex p-4 bg-red-100 dark:bg-red-900/50 rounded-full mb-4">
            <Trash2 className="w-8 h-8 text-red-600 dark:text-red-400" />
          </div>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            Are you sure you want to delete <strong>{deletingCandidate?.name}</strong>? Any votes for this candidate will also be removed.
          </p>
          <div className="flex justify-center gap-3">
            <Button
              variant="outline"
              onClick={() => {
                setShowDeleteModal(false);
                setDeletingCandidate(null);
              }}
            >
              Cancel
            </Button>
            <Button variant="danger" onClick={handleDelete}>
              Delete
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
