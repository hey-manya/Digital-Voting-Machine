import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import {
  Trophy,
  BarChart3,
  Users,
  Vote,
  ArrowLeft,
  Download,
  TrendingUp,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import type { Election, Candidate } from '../types';

interface CandidateWithVotes extends Candidate {
  vote_count: number;
  percentage: number;
}

interface ResultsData {
  election: Election;
  candidates: CandidateWithVotes[];
  total_votes: number;
  winner: CandidateWithVotes | null;
}

const COLORS = ['#3b82f6', '#6366f1', '#8b5cf6', '#ec4899', '#f43f5e', '#f97316', '#eab308', '#22c55e'];

interface ResultsProps {
  adminView?: boolean;
}

export function Results({ adminView = false }: ResultsProps) {
  const { electionId } = useParams<{ electionId: string }>();
  const [elections, setElections] = useState<Election[]>([]);
  const [selectedElection, setSelectedElection] = useState<Election | null>(null);
  const [results, setResults] = useState<ResultsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    fetchElections();
  }, []);

  useEffect(() => {
    if (electionId) {
      const election = elections.find(e => e.id === electionId);
      if (election) {
        setSelectedElection(election);
        fetchResults(election.id);
      }
    } else if (elections.length > 0) {
      const completed = elections.filter(e => e.status === 'completed' || e.status === 'active');
      if (completed.length > 0) {
        setSelectedElection(completed[0]);
        fetchResults(completed[0].id);
      }
    }
  }, [electionId, elections]);

  const fetchElections = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('elections')
      .select('*')
      .in('status', ['completed', 'active'])
      .order('end_time', { ascending: false });

    setElections(data as Election[] || []);
    setLoading(false);
  };

  const fetchResults = async (electionId: string) => {
    setLoading(true);

    // Fetch election
    const { data: electionData } = await supabase
      .from('elections')
      .select('*')
      .eq('id', electionId)
      .maybeSingle();

    if (!electionData) {
      setLoading(false);
      return;
    }

    // Fetch candidates
    const { data: candidatesData } = await supabase
      .from('candidates')
      .select('*')
      .eq('election_id', electionId);

    // Fetch vote counts for each candidate
    const candidatesWithVotes: CandidateWithVotes[] = await Promise.all(
      (candidatesData || []).map(async (candidate) => {
        const { count } = await supabase
          .from('votes')
          .select('*', { count: 'exact', head: true })
          .eq('candidate_id', candidate.id);

        return {
          ...candidate,
          vote_count: count || 0,
        };
      })
    );

    // Get total votes
    const { count: totalVotes } = await supabase
      .from('votes')
      .select('*', { count: 'exact', head: true })
      .eq('election_id', electionId);

    // Calculate percentages
    const total = totalVotes || 0;
    const processedCandidates = candidatesWithVotes.map(c => ({
      ...c,
      percentage: total > 0 ? Math.round((c.vote_count / total) * 100 * 10) / 10 : 0,
    }));

    // Sort by vote count
    processedCandidates.sort((a, b) => b.vote_count - a.vote_count);

    // Find winner
    const winner = processedCandidates.length > 0 ? processedCandidates[0] : null;

    setResults({
      election: electionData as Election,
      candidates: processedCandidates,
      total_votes: total,
      winner: winner.vote_count > 0 ? winner : null,
    });

    setLoading(false);
  };

  const handleElectionChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const election = elections.find(el => el.id === e.target.value);
    if (election) {
      setSelectedElection(election);
      fetchResults(election.id);
    }
  };

  const handleDownloadCSV = async () => {
    if (!results) return;

    setDownloading(true);

    // Generate CSV
    const headers = ['Candidate', 'Party', 'Votes', 'Percentage'];
    const rows = results.candidates.map(c => [
      c.name,
      c.party_name,
      c.vote_count.toString(),
      `${c.percentage}%`,
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(',')),
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${results.election.title.replace(/\s+/g, '_')}_results.csv`;
    a.click();
    URL.revokeObjectURL(url);

    setDownloading(false);
  };

  if (loading && elections.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  const pieData = results?.candidates.map(c => ({
    name: c.name,
    value: c.vote_count,
  })) || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          {adminView && (
            <Link to="/admin" className="inline-flex items-center gap-2 text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-2">
              <ArrowLeft className="w-4 h-4" />
              Back to Dashboard
            </Link>
          )}
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Election Results
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            {adminView ? 'Live vote counts and statistics' : 'View election results and winner'}
          </p>
        </div>
        {results && (
          <Button variant="outline" onClick={handleDownloadCSV} loading={downloading}>
            <Download className="w-4 h-4 mr-2" />
            Export CSV
          </Button>
        )}
      </div>

      {/* Election Selector */}
      <Card className="mb-8">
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
                  {election.title} ({election.status})
                </option>
              ))}
            </select>
          </div>
          {selectedElection && (
            <div className="flex items-center gap-4 text-sm text-gray-500 dark:text-gray-400">
              <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                selectedElection.status === 'active'
                  ? 'bg-green-100 dark:bg-green-900/50 text-green-700 dark:text-green-300'
                  : 'bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300'
              }`}>
                {selectedElection.status.charAt(0).toUpperCase() + selectedElection.status.slice(1)}
              </span>
            </div>
          )}
        </div>
      </Card>

      {loading ? (
        <div className="flex justify-center py-12">
          <LoadingSpinner size="lg" />
        </div>
      ) : results ? (
        <>
          {/* Stats */}
          <div className="grid sm:grid-cols-3 gap-6 mb-8">
            <Card className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 border-blue-200 dark:border-blue-800">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-blue-600 rounded-xl">
                  <Vote className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Total Votes</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{results.total_votes}</p>
                </div>
              </div>
            </Card>

            <Card className="bg-gradient-to-br from-purple-50 to-violet-50 dark:from-purple-900/20 dark:to-violet-900/20 border-purple-200 dark:border-purple-800">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-purple-600 rounded-xl">
                  <Users className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Candidates</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{results.candidates.length}</p>
                </div>
              </div>
            </Card>

            <Card className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 border-green-200 dark:border-green-800">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-green-600 rounded-xl">
                  <TrendIngUp className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Voter Turnout</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">--</p>
                </div>
              </div>
            </Card>
          </div>

          {/* Winner Announcement */}
          {results.winner && (
            <Card className="mb-8 bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-400 dark:from-amber-600 dark:via-yellow-600 dark:to-orange-600 text-white border-0 overflow-hidden relative">
              <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxscnVsZT0iZXZlbm9kZCI+PGNpcmNsZSBjeD0iMzAiIGN5PSIzMCIgcj0iMiIgZmlsbD0icmdiYSgyNTUsMjU1LDI1NSwwLjMpIi8+PC9nPjwvc3ZnPg==')] opacity-30" />
              <div className="relative p-8 text-center">
                <div className="inline-flex p-4 bg-white/20 rounded-full mb-4">
                  <Trophy className="w-12 h-12" />
                </div>
                <h2 className="text-xl font-medium opacity-80 mb-2">Winner</h2>
                <div className="text-3xl font-bold mb-2">{results.winner.name}</div>
                <div className="text-lg opacity-80 mb-4">{results.winner.party_name}</div>
                <div className="inline-flex items-center gap-4 bg-white/20 rounded-full px-6 py-3">
                  <span className="text-2xl font-bold">{results.winner.vote_count}</span>
                  <span className="opacity-80">votes</span>
                  <span className="text-xl font-bold">{results.winner.percentage}%</span>
                </div>
              </div>
            </Card>
          )}

          {/* Charts */}
          <div className="grid lg:grid-cols-2 gap-8 mb-8">
            {/* Bar Chart */}
            <Card padding="lg">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Vote Distribution
              </h3>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={results.candidates} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.2} />
                    <XAxis type="number" stroke="#6b7280" />
                    <YAxis
                      dataKey="name"
                      type="category"
                      stroke="#6b7280"
                      width={100}
                      tick={{ fontSize: 12 }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#1f2937',
                        border: 'none',
                        borderRadius: '0.75rem',
                        color: '#fff'
                      }}
                      formatter={(value: number) => [`${value} votes`, 'Votes']}
                    />
                    <Bar dataKey="vote_count" radius={[0, 8, 8, 0]}>
                      {results.candidates.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            {/* Pie Chart */}
            <Card padding="lg">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Vote Share
              </h3>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {results.candidates.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#1f2937',
                        border: 'none',
                        borderRadius: '0.75rem',
                        color: '#fff'
                      }}
                      formatter={(value: number) => [`${value} votes`, 'Votes']}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap justify-center gap-4 mt-4">
                {results.candidates.map((candidate, index) => (
                  <div key={candidate.id} className="flex items-center gap-2">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: COLORS[index % COLORS.length] }}
                    />
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                      {candidate.name}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          {/* Results Table */}
          <Card>
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Detailed Results
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 dark:bg-gray-800">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Rank
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Candidate
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Party
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Votes
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Percentage
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                  {results.candidates.map((candidate, index) => (
                    <tr key={candidate.id} className="hover:bg-gray-50 dark:hover:bg-gray-800">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className={`flex items-center justify-center w-8 h-8 rounded-full ${
                          index === 0 ? 'bg-gradient-to-r from-amber-400 to-orange-400 text-white' :
                          index === 1 ? 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300' :
                          index === 2 ? 'bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-400' :
                          'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400'
                        }`}>
                          {index + 1}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full overflow-hidden bg-gradient-to-br from-blue-400 to-indigo-500 flex items-center justify-center text-white font-medium">
                            {candidate.photo_url ? (
                              <img src={candidate.photo_url} alt={candidate.name} className="w-full h-full object-cover" />
                            ) : (
                              candidate.name.charAt(0)
                            )}
                          </div>
                          <span className="font-medium text-gray-900 dark:text-white">{candidate.name}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-gray-600 dark:text-gray-400">
                        {candidate.party_name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right font-medium text-gray-900 dark:text-white">
                        {candidate.vote_count.toLocaleString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right">
                        <div className="flex items-center justify-end gap-2">
                          <div className="w-20 h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full"
                              style={{ width: `${candidate.percentage}%` }}
                            />
                          </div>
                          <span className="text-sm text-gray-600 dark:text-gray-400">
                            {candidate.percentage}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      ) : (
        <Card className="text-center py-12">
          <BarChart3 className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            No Results Available
          </h3>
          <p className="text-gray-600 dark:text-gray-400">
            Select an election to view results
          </p>
        </Card>
      )}
    </div>
  );
}
