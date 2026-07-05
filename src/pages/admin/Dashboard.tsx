import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import {
  Users,
  Vote,
  BarChart3,
  Calendar,
  Clock,
  Trophy,
  TrendingUp,
  CheckCircle,
  AlertCircle,
  Plus,
} from 'lucide-react';

interface DashboardStats {
  totalElections: number;
  activeElections: number;
  totalCandidates: number;
  totalVotes: number;
  totalVoters: number;
}

interface RecentElection {
  id: string;
  title: string;
  status: string;
  start_time: string;
  end_time: string;
  vote_count: number;
}

export function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats>({
    totalElections: 0,
    activeElections: 0,
    totalCandidates: 0,
    totalVotes: 0,
    totalVoters: 0,
  });
  const [recentElections, setRecentElections] = useState<RecentElection[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const now = new Date().toISOString();

        // Fetch elections count
        const { count: totalElections } = await supabase
          .from('elections')
          .select('*', { count: 'exact', head: true });

        const { count: activeElections } = await supabase
          .from('elections')
          .select('*', { count: 'exact', head: true })
          .eq('status', 'active')
          .lte('start_time', now)
          .gte('end_time', now);

        // Fetch candidates count
        const { count: totalCandidates } = await supabase
          .from('candidates')
          .select('*', { count: 'exact', head: true });

        // Fetch votes count
        const { count: totalVotes } = await supabase
          .from('votes')
          .select('*', { count: 'exact', head: true });

        // Fetch voters count
        const { count: totalVoters } = await supabase
          .from('profiles')
          .select('*', { count: 'exact', head: true })
          .eq('role', 'voter');

        // Fetch recent elections
        const { data: electionsData } = await supabase
          .from('elections')
          .select(`
            id,
            title,
            status,
            start_time,
            end_time,
            votes (count)
          `)
          .order('created_at', { ascending: false })
          .limit(5);

        const processedElections = (electionsData || []).map((e: any) => ({
          id: e.id,
          title: e.title,
          status: e.status,
          start_time: e.start_time,
          end_time: e.end_time,
          vote_count: e.votes?.[0]?.count || 0,
        }));

        setStats({
          totalElections: totalElections || 0,
          activeElections: activeElections || 0,
          totalCandidates: totalCandidates || 0,
          totalVotes: totalVotes || 0,
          totalVoters: totalVoters || 0,
        });
        setRecentElections(processedElections);
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  const statCards = [
    {
      title: 'Total Elections',
      value: stats.totalElections,
      icon: Calendar,
      color: 'from-blue-500 to-indigo-500',
      change: `${stats.activeElections} active`,
    },
    {
      title: 'Active Elections',
      value: stats.activeElections,
      icon: Vote,
      color: 'from-green-500 to-emerald-500',
      change: 'Currently running',
    },
    {
      title: 'Total Candidates',
      value: stats.totalCandidates,
      icon: Users,
      color: 'from-purple-500 to-violet-500',
      change: 'Across all elections',
    },
    {
      title: 'Total Votes',
      value: stats.totalVotes,
      icon: TrendingUp,
      color: 'from-amber-500 to-orange-500',
      change: 'All time',
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Admin Dashboard
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Manage elections, candidates, and view live results
          </p>
        </div>
        <Link to="/admin/elections">
          <Button>
            <Plus className="w-4 h-4 mr-2" />
            New Election
          </Button>
        </Link>
      </div>

      {/* Stats Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {statCards.map((stat, i) => (
          <Card key={i} className="overflow-hidden">
            <div className="flex items-start justify-between">
              <div className={`p-3 bg-gradient-to-br ${stat.color} rounded-xl shadow-lg`}>
                <stat.icon className="w-6 h-6 text-white" />
              </div>
              <span className="text-xs text-gray-500 dark:text-gray-400">{stat.change}</span>
            </div>
            <div className="mt-4">
              <p className="text-3xl font-bold text-gray-900 dark:text-white">{stat.value}</p>
              <p className="text-sm text-gray-600 dark:text-gray-400">{stat.title}</p>
            </div>
          </Card>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="grid md:grid-cols-3 gap-6 mb-8">
        <Link to="/admin/elections">
          <Card hover className="flex items-center gap-4 p-6">
            <div className="p-3 bg-blue-100 dark:bg-blue-900/50 rounded-xl">
              <Calendar className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white">Manage Elections</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">Create and configure elections</p>
            </div>
          </Card>
        </Link>

        <Link to="/admin/candidates">
          <Card hover className="flex items-center gap-4 p-6">
            <div className="p-3 bg-purple-100 dark:bg-purple-900/50 rounded-xl">
              <Users className="w-6 h-6 text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white">Manage Candidates</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">Add and edit candidate profiles</p>
            </div>
          </Card>
        </Link>

        <Link to="/results">
          <Card hover className="flex items-center gap-4 p-6">
            <div className="p-3 bg-green-100 dark:bg-green-900/50 rounded-xl">
              <Trophy className="w-6 h-6 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white">View Results</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">Live vote counts and winners</p>
            </div>
          </Card>
        </Link>
      </div>

      {/* Recent Elections */}
      <Card>
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
              Recent Elections
            </h2>
            <Link to="/admin/elections">
              <Button variant="ghost" size="sm">
                View All
              </Button>
            </Link>
          </div>
        </div>

        {recentElections.length === 0 ? (
          <div className="p-8 text-center">
            <AlertCircle className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
            <p className="text-gray-600 dark:text-gray-400">No elections created yet</p>
            <Link to="/admin/elections" className="inline-block mt-4">
              <Button size="sm">Create First Election</Button>
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-gray-200 dark:divide-gray-700">
            {recentElections.map((election) => (
              <div key={election.id} className="p-4 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                <div className="flex items-center gap-4">
                  <div className={`p-2 rounded-lg ${
                    election.status === 'active'
                      ? 'bg-green-100 dark:bg-green-900/50'
                      : election.status === 'completed'
                      ? 'bg-gray-100 dark:bg-gray-700'
                      : 'bg-amber-100 dark:bg-amber-900/50'
                  }`}>
                    {election.status === 'active' ? (
                      <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
                    ) : election.status === 'completed' ? (
                      <Trophy className="w-5 h-5 text-gray-500" />
                    ) : (
                      <Clock className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                    )}
                  </div>
                  <div>
                    <h3 className="font-medium text-gray-900 dark:text-white">
                      {election.title}
                    </h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {election.vote_count} votes cast
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className={`px-3 py-1 text-xs font-medium rounded-full ${
                    election.status === 'active'
                      ? 'bg-green-100 dark:bg-green-900/50 text-green-700 dark:text-green-300'
                      : election.status === 'completed'
                      ? 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                      : 'bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300'
                  }`}>
                    {election.status.charAt(0).toUpperCase() + election.status.slice(1)}
                  </span>
                  <Link to={`/admin/results/${election.id}`}>
                    <Button variant="ghost" size="sm">
                      <BarChart3 className="w-4 h-4" />
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
