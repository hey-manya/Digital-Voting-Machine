import { useEffect, useState } from 'react';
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
  Calendar,
  Clock,
  CheckCircle,
  XCircle,
  MoreVertical,
  Play,
  Square,
  Users,
  AlertCircle,
} from 'lucide-react';
import type { Election } from '../../types';

type ElectionStatus = 'draft' | 'active' | 'completed' | 'cancelled';

export function ManageElections() {
  const [elections, setElections] = useState<Election[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [editingElection, setEditingElection] = useState<Election | null>(null);
  const [deletingElection, setDeletingElection] = useState<Election | null>(null);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    start_time: '',
    end_time: '',
  });
  const [error, setError] = useState('');

  useEffect(() => {
    fetchElections();
  }, []);

  const fetchElections = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('elections')
      .select('*')
      .order('created_at', { ascending: false });

    setElections(data as Election[] || []);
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
      title: '',
      description: '',
      start_time: '',
      end_time: '',
    });
    setEditingElection(null);
    setError('');
  };

  const openCreateModal = () => {
    resetForm();
    setShowModal(true);
  };

  const openEditModal = (election: Election) => {
    setEditingElection(election);
    setFormData({
      title: election.title,
      description: election.description || '',
      start_time: election.start_time.slice(0, 16),
      end_time: election.end_time.slice(0, 16),
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);

    try {
      if (editingElection) {
        const { error: updateError } = await supabase
          .from('elections')
          .update({
            title: formData.title,
            description: formData.description,
            start_time: new Date(formData.start_time).toISOString(),
            end_time: new Date(formData.end_time).toISOString(),
          })
          .eq('id', editingElection.id);

        if (updateError) throw updateError;
      } else {
        const { error: insertError } = await supabase
          .from('elections')
          .insert({
            title: formData.title,
            description: formData.description,
            start_time: new Date(formData.start_time).toISOString(),
            end_time: new Date(formData.end_time).toISOString(),
            status: 'draft',
          });

        if (insertError) throw insertError;
      }

      setShowModal(false);
      resetForm();
      fetchElections();
    } catch (err: any) {
      setError(err.message || 'Failed to save election');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (election: Election, newStatus: ElectionStatus) => {
    const { error } = await supabase
      .from('elections')
      .update({ status: newStatus })
      .eq('id', election.id);

    if (!error) fetchElections();
  };

  const handleDelete = async () => {
    if (!deletingElection) return;

    const { error } = await supabase
      .from('elections')
      .delete()
      .eq('id', deletingElection.id);

    if (!error) {
      setShowDeleteModal(false);
      setDeletingElection(null);
      fetchElections();
    }
  };

  const getStatusActions = (election: Election) => {
    if (election.status === 'draft') {
      return (
        <Button
          size="sm"
          variant="ghost"
          onClick={() => handleStatusChange(election, 'active')}
        >
          <Play className="w-4 h-4 text-green-600" />
        </Button>
      );
    }
    if (election.status === 'active') {
      return (
        <Button
          size="sm"
          variant="ghost"
          onClick={() => handleStatusChange(election, 'completed')}
        >
          <Square className="w-4 h-4 text-amber-600" />
        </Button>
      );
    }
    return null;
  };

  const getStatusBadge = (status: ElectionStatus) => {
    const styles = {
      draft: 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300',
      active: 'bg-green-100 dark:bg-green-900/50 text-green-700 dark:text-green-300',
      completed: 'bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300',
      cancelled: 'bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-300',
    };

    return (
      <span className={`px-2 py-1 text-xs font-medium rounded-full ${styles[status]}`}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  };

  if (loading) {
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
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Manage Elections
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Create and manage all elections
          </p>
        </div>
        <Button onClick={openCreateModal}>
          <Plus className="w-4 h-4 mr-2" />
          New Election
        </Button>
      </div>

      {/* Elections List */}
      {elections.length === 0 ? (
        <Card className="text-center py-12">
          <Calendar className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            No Elections Yet
          </h3>
          <p className="text-gray-600 dark:text-gray-400 mb-4">
            Create your first election to get started.
          </p>
          <Button onClick={openCreateModal}>
            <Plus className="w-4 h-4 mr-2" />
            Create Election
          </Button>
        </Card>
      ) : (
        <div className="grid gap-4">
          {elections.map((election) => (
            <Card key={election.id} className="hover:shadow-lg transition-shadow">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className={`p-3 rounded-xl ${
                    election.status === 'active'
                      ? 'bg-green-100 dark:bg-green-900/50'
                      : 'bg-gray-100 dark:bg-gray-700'
                  }`}>
                    <Calendar className={`w-6 h-6 ${
                      election.status === 'active'
                        ? 'text-green-600 dark:text-green-400'
                        : 'text-gray-500'
                    }`} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900 dark:text-white text-lg">
                      {election.title}
                    </h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-1">
                      {election.description}
                    </p>
                    <div className="flex items-center gap-4 mt-2 text-sm text-gray-500 dark:text-gray-400">
                      <span className="flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        {new Date(election.start_time).toLocaleString()} - {new Date(election.end_time).toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {getStatusBadge(election.status)}
                  {getStatusActions(election)}
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => openEditModal(election)}
                  >
                    <Edit className="w-4 h-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setDeletingElection(election);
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
        title={editingElection ? 'Edit Election' : 'Create New Election'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl text-red-700 dark:text-red-300 flex items-center gap-2">
              <AlertCircle className="w-5 h-5" />
              {error}
            </div>
          )}

          <Input
            label="Election Title"
            name="title"
            value={formData.title}
            onChange={handleChange}
            placeholder="Presidential Election 2024"
            required
          />

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
              Description
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows={3}
              placeholder="Describe the election..."
              className="w-full px-4 py-2.5 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-xl text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label="Start Time"
              name="start_time"
              type="datetime-local"
              value={formData.start_time}
              onChange={handleChange}
              required
            />
            <Input
              label="End Time"
              name="end_time"
              type="datetime-local"
              value={formData.end_time}
              onChange={handleChange}
              required
            />
          </div>

          <div className="flex justify-end gap-3">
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
              {editingElection ? 'Update Election' : 'Create Election'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setDeletingElection(null);
        }}
        title="Delete Election"
        size="sm"
      >
        <div className="text-center py-4">
          <div className="inline-flex p-4 bg-red-100 dark:bg-red-900/50 rounded-full mb-4">
            <Trash2 className="w-8 h-8 text-red-600 dark:text-red-400" />
          </div>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            Are you sure you want to delete <strong>{deletingElection?.title}</strong>? This action cannot be undone and will also delete all associated candidates and votes.
          </p>
          <div className="flex justify-center gap-3">
            <Button
              variant="outline"
              onClick={() => {
                setShowDeleteModal(false);
                setDeletingElection(null);
              }}
            >
              Cancel
            </Button>
            <Button variant="danger" onClick={handleDelete}>
              Delete Election
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
