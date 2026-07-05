import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../hooks/useAuth';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import {
  Vote,
  Clock,
  CheckCircle,
  Calendar,
  Trophy,
  AlertCircle,
  ArrowRight,
} from 'lucide-react';
import type { Election } from '../../types';

interface ElectionWithVoteStatus extends Election {
  has_voted: boolean;
  candidate_count: number;
}

export function VoterDashboard() {
  const { user, profile } = useAuth();
  const [activeElections, setActiveElections] = useState<ElectionWithVoteStatus[]>([]);
  const [completedElections, setCompletedElections] = useState<ElectionWithVoteStatus[]>([]);
  const [stats, setStats] = useState({ totalVotes: 0, pendingElections: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      if (!user) return;

      try {
        const now = new Date().toISOString();

        // Fetch active elections
        const { data: activeData } = await supabase
          .from('elections')
          .select(`
            *,
            candidates (count)
          `)
          .eq('status', 'active')
          .lte('start_time', now)
          .gte('end_time', now)
          .order('end_time', { ascending: true });

        // Fetch completed elections
        const { data: completedData } = await supabase
          .from('elections')
          .select('*')
          .eq('status', 'completed')
          .order('end_time', { ascending: false })
          .limit(5);

        // Fetch user's votes
        const { data: votes } = await supabase
          .from('votes')
          .select('election_id')
          .eq('voter_id', user.id);

        const votedElectionIds = new Set(votes?.map(v => v.election_id) || []);

        // Process active elections
        const activeWithStatus: ElectionWithVoteStatus[] = (activeData || []).map(e => ({
          ...e,
          candidate_count: (e as any).candidates?.[0]?.count || 0,
          has_voted: votedElectionIds.has(e.id),
        }));

        // Process completed elections
        const completedWithStatus: ElectionWithVoteStatus[] = (completedData || []).map(e => ({
          ...e,
          candidate_count: 0,
          has_voted: votedElectionIds.has(e.id),
        }));

        setActiveElections(activeWithStatus);
        setCompletedElections(completedWithStatus);
        setStats({
          totalVotes: votes?.length || 0,
          pendingElections: activeWithStatus.filter(e => !e.has_voted).length,
        });
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [user]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Welcome Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          Welcome back, {profile?.full_name?.split(' ')[0]}!
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Here's your voting overview
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid sm:grid-cols-3 gap-6 mb-8">
        <Card className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 border-blue-200 dark:border-blue-800">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-blue-600 rounded-xl shadow-lg">
              <Vote className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Votes Cast</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.totalVotes}</p>
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 border-amber-200 dark:border-amber-800">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-amber-600 rounded-xl shadow-lg">
              <Clock className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Pending Votes</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.pendingElections}</p>
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 border-green-200 dark:border-green-800">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-green-600 rounded-xl shadow-lg">
              <CheckCircle className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Verification Status</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">Verified</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Active Elections */}
      <section className="mb-10">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Active Elections</h2>
            <p className="text-gray-600 dark:text-gray-400">Cast your vote now</p>
          </div>
        </div>

        {activeElections.length === 0 ? (
          <Card className="text-center py-12">
            <div className="inline-flex p-4 bg-gray-100 dark:bg-gray-800 rounded-full mb-4">
              <Vote className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
              No Active Elections
            </h3>
            <p className="text-gray-600 dark:text-gray-400">
              There are no elections currently accepting votes. Check back later.
            </p>
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {activeElections.map((election) => (
              <Card key={election.id} hover className="overflow-hidden">
                <div className="p-5">
                  <div className="flex items-start justify-between mb-4">
                    <div className="p-2 bg-blue-100 dark:bg-blue-900/50 rounded-lg">
                      <Calendar className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                    </div>
                    {election.has_voted ? (
                      <span className="px-3 py-1 bg-green-100 dark:bg-green-900/50 text-green-700 dark:text-green-300 text-xs font-medium rounded-full flex items-center gap-1">
                        <CheckCircle className="w-3 h-3" />
                        Voted
                      </span>
                    ) : (
                      <span className="px-3 py-1 bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 text-xs font-medium rounded-full flex items-center gap-1">
                        <span className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" />
                        Active
                      </span>
                    )}
                  </div>

                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2 line-clamp-1">
                    {election.title}
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2 mb-4">
                    {election.description}
                  </p>

                  <div className="flex items-center justify-between text-sm text-gray-500 dark:text-gray-400 mb-4">
                    <span>{election.candidate_count} Candidates</span>
                    <span>Ends {new Date(election.end_time).toLocaleDateString()}</span>
                  </div>

                  {election.has_voted ? (
                    <Button variant="secondary" className="w-full" disabled>
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Already Voted
                    </Button>
                  ) : (
                    <Link to={`/vote/${election.id}`}>
                      <Button className="w-full">
                        Vote Now
                        <ArrowRight className="w-4 h-4 ml-2" />
                      </Button>
                    </Link>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Completed Elections */}
      {completedElections.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Past Elections</h2>
              <p className="text-gray-600 dark:text-gray-400">View results from completed elections</p>
            </div>
            <Link to="/results">
              <Button variant="outline">
                View All Results
              </Button>
            </Link>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {completedElections.slice(0, 4).map((election) => (
              <Card key={election.id} hover className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-gray-900 dark:text-white">
                      {election.title}
                    </h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      Ended {new Date(election.end_time).toLocaleDateString()}
                    </p>
                  </div>
                  <Link to={`/results/${election.id}`}>
                    <Button variant="ghost" size="sm">
                      <Trophy className="w-4 h-4 mr-2" />
                      Results
                    </Button>
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
