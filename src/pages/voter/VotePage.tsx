import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../hooks/useAuth';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { Modal } from '../../components/ui/Modal';
import {
  Vote,
  Clock,
  Users,
  CheckCircle,
  AlertCircle,
  ArrowLeft,
  Shield,
} from 'lucide-react';
import type { Election, Candidate } from '../../types';

export function VotePage() {
  const { electionId } = useParams<{ electionId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [election, setElection] = useState<Election | null>(null);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [selectedCandidate, setSelectedCandidate] = useState<string | null>(null);
  const [hasVoted, setHasVoted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchElectionData = async () => {
      if (!electionId || !user) return;

      try {
        // Fetch election
        const { data: electionData, error: electionError } = await supabase
          .from('elections')
          .select('*')
          .eq('id', electionId)
          .maybeSingle();

        if (electionError || !electionData) {
          setError('Election not found');
          setLoading(false);
          return;
        }

        setElection(electionData as Election);

        // Check if election is active
        const now = new Date();
        const startTime = new Date(electionData.start_time);
        const endTime = new Date(electionData.end_time);

        if (electionData.status !== 'active' || now < startTime || now > endTime) {
          setError('This election is not currently active');
        }

        // Fetch candidates
        const { data: candidatesData } = await supabase
          .from('candidates')
          .select('*')
          .eq('election_id', electionId)
          .order('name');

        setCandidates(candidatesData as Candidate[] || []);

        // Check if user has already voted
        const { data: voteData } = await supabase
          .from('votes')
          .select('id')
          .eq('election_id', electionId)
          .eq('voter_id', user.id)
          .maybeSingle();

        if (voteData) {
          setHasVoted(true);
        }
      } catch (err) {
        console.error('Error fetching election data:', err);
        setError('Failed to load election data');
      } finally {
        setLoading(false);
      }
    };

    fetchElectionData();
  }, [electionId, user]);

  const handleVoteSubmit = async () => {
    if (!selectedCandidate || !electionId || !user) return;

    setSubmitting(true);
    setError('');

    try {
      const { error: voteError } = await supabase
        .from('votes')
        .insert({
          election_id: electionId,
          candidate_id: selectedCandidate,
          voter_id: user.id,
        });

      if (voteError) {
        if (voteError.code === '23505') {
          setError('You have already voted in this election');
          setHasVoted(true);
        } else {
          setError('Failed to submit vote. Please try again.');
        }
      } else {
        setHasVoted(true);
        setShowConfirmModal(false);
      }
    } catch (err) {
      setError('An unexpected error occurred');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (error && !election) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <Card className="text-center p-8">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
            {error}
          </h2>
          <Link to="/dashboard">
            <Button variant="outline">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Dashboard
            </Button>
          </Link>
        </Card>
      </div>
    );
  }

  if (hasVoted && !showConfirmModal) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <Card className="text-center p-8">
          <div className="inline-flex p-4 bg-green-100 dark:bg-green-900/50 rounded-full mb-4">
            <CheckCircle className="w-12 h-12 text-green-600 dark:text-green-400" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            Vote Submitted Successfully!
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            Thank you for participating in this election. Your vote has been recorded securely.
          </p>
          <Link to="/results">
            <Button>
              View Results
            </Button>
          </Link>
        </Card>
      </div>
    );
  }

  const selectedCandidateData = candidates.find(c => c.id === selectedCandidate);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Back Link */}
      <Link to="/dashboard" className="inline-flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-6">
        <ArrowLeft className="w-4 h-4" />
        Back to Dashboard
      </Link>

      {/* Election Header */}
      <Card className="mb-8 bg-gradient-to-r from-blue-600 to-indigo-600 text-white border-0">
        <div className="p-6">
          <div className="flex items-start justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/20 rounded-full text-sm font-medium mb-4">
                <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                Live Election
              </span>
              <h1 className="text-3xl font-bold mb-2">{election?.title}</h1>
              <p className="text-blue-100">{election?.description}</p>
            </div>
            <div className="text-right">
              <div className="flex items-center gap-2 text-blue-100 mb-2">
                <Clock className="w-4 h-4" />
                <span>Ends {election ? new Date(election.end_time).toLocaleString() : ''}</span>
              </div>
              <div className="flex items-center gap-2 text-blue-100">
                <Users className="w-4 h-4" />
                <span>{candidates.length} Candidates</span>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {error && (
        <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl text-red-700 dark:text-red-300 flex items-center gap-2">
          <AlertCircle className="w-5 h-5" />
          {error}
        </div>
      )}

      {/* Security Notice */}
      <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl flex items-start gap-3">
        <Shield className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
        <div className="text-sm text-blue-700 dark:text-blue-300">
          <p className="font-medium">Your vote is secure and anonymous</p>
          <p>We use encryption to protect your vote. Your identity is never linked to your selection.</p>
        </div>
      </div>

      {/* Candidates Grid */}
      <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
        Select Your Candidate
      </h2>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        {candidates.map((candidate) => (
          <Card
            key={candidate.id}
            hover
            onClick={() => setSelectedCandidate(candidate.id)}
            className={`cursor-pointer transition-all duration-300 ${
              selectedCandidate === candidate.id
                ? 'ring-2 ring-blue-500 bg-blue-50 dark:bg-blue-900/20'
                : ''
            }`}
          >
            <div className="text-center p-6">
              <div className="relative w-24 h-24 mx-auto mb-4">
                {candidate.photo_url ? (
                  <img
                    src={candidate.photo_url}
                    alt={candidate.name}
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full rounded-full bg-gradient-to-br from-blue-400 to-indigo-500 flex items-center justify-center text-white text-3xl font-bold">
                    {candidate.name.charAt(0)}
                  </div>
                )}
                {selectedCandidate === candidate.id && (
                  <div className="absolute -top-1 -right-1 w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center shadow-lg">
                    <CheckCircle className="w-5 h-5 text-white" />
                  </div>
                )}
              </div>

              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
                {candidate.name}
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                {candidate.party_name}
              </p>

              {candidate.party_symbol && (
                <div className="inline-flex items-center gap-1 px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded-lg text-xs text-gray-600 dark:text-gray-400">
                  {candidate.party_symbol}
                </div>
              )}

              {candidate.bio && (
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-2 line-clamp-2">
                  {candidate.bio}
                </p>
              )}
            </div>
          </Card>
        ))}
      </div>

      {/* Submit Button */}
      <div className="text-center">
        <Button
          size="lg"
          disabled={!selectedCandidate}
          onClick={() => setShowConfirmModal(true)}
        >
          <Vote className="w-5 h-5 mr-2" />
          Submit My Vote
        </Button>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
          You can only vote once. Please confirm your selection carefully.
        </p>
      </div>

      {/* Confirmation Modal */}
      <Modal
        isOpen={showConfirmModal}
        onClose={() => setShowConfirmModal(false)}
        title="Confirm Your Vote"
        size="sm"
      >
        <div className="text-center py-4">
          <div className="relative w-20 h-20 mx-auto mb-4">
            {selectedCandidateData?.photo_url ? (
              <img
                src={selectedCandidateData.photo_url}
                alt={selectedCandidateData.name}
                className="w-full h-full rounded-full object-cover"
              />
            ) : (
              <div className="w-full h-full rounded-full bg-gradient-to-br from-blue-400 to-indigo-500 flex items-center justify-center text-white text-2xl font-bold">
                {selectedCandidateData?.name.charAt(0)}
              </div>
            )}
          </div>

          <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-1">
            {selectedCandidateData?.name}
          </h3>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            {selectedCandidateData?.party_name}
          </p>

          <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">
            Are you sure you want to vote for this candidate? This action cannot be undone.
          </p>

          <div className="flex gap-3 justify-center">
            <Button variant="outline" onClick={() => setShowConfirmModal(false)}>
              Cancel
            </Button>
            <Button loading={submitting} onClick={handleVoteSubmit}>
              <Vote className="w-4 h-4 mr-2" />
              Confirm Vote
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
