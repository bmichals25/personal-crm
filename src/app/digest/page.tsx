'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  RefreshCw,
  TrendingUp,
  TrendingDown,
  Users,
  Calendar,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import { Contact, FollowUp, Interaction } from '@/types/database';
import { formatDistanceToNow, subDays, isAfter, startOfDay } from 'date-fns';

interface DigestData {
  contacts: Contact[];
  followUps: FollowUp[];
  interactions: Interaction[];
}

export default function DigestPage() {
  const [data, setData] = useState<DigestData | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    try {
      const [contactsRes, followUpsRes, interactionsRes] = await Promise.all([
        fetch('/api/contacts'),
        fetch('/api/follow-ups'),
        fetch('/api/interactions'),
      ]);

      const contacts = contactsRes.ok ? await contactsRes.json() : [];
      const followUps = followUpsRes.ok ? await followUpsRes.json() : [];
      const interactions = interactionsRes.ok ? await interactionsRes.json() : [];

      setData({ contacts, followUps, interactions });
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  }

  const handleRefresh = async () => {
    setGenerating(true);
    await fetchData();
    setGenerating(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <p className="text-muted-foreground">Failed to load digest data</p>
        <Button onClick={handleRefresh}>Try Again</Button>
      </div>
    );
  }

  const { contacts, followUps, interactions } = data;

  // Calculate insights
  const today = startOfDay(new Date());
  const last7Days = subDays(today, 7);
  const last30Days = subDays(today, 30);

  const recentInteractions = interactions.filter((i) =>
    isAfter(new Date(i.interaction_date), last7Days)
  );

  const overdueFollowUps = followUps.filter(
    (f) => f.due_date && new Date(f.due_date) < today && f.status !== 'done'
  );

  const upcomingFollowUps = followUps.filter(
    (f) =>
      f.due_date &&
      new Date(f.due_date) >= today &&
      new Date(f.due_date) <= subDays(today, -7) &&
      f.status !== 'done'
  );

  const dormantContacts = contacts.filter((c) => {
    if (!c.last_interaction_date) return true;
    return new Date(c.last_interaction_date) < last30Days;
  });

  const activeContacts = contacts.filter((c) => {
    if (!c.last_interaction_date) return false;
    return new Date(c.last_interaction_date) >= last7Days;
  });

  const sentimentBreakdown = interactions.reduce(
    (acc, i) => {
      if (i.sentiment) acc[i.sentiment] = (acc[i.sentiment] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>
  );

  const relationshipStrengthBreakdown = contacts.reduce(
    (acc, c) => {
      acc[c.relationship_strength] = (acc[c.relationship_strength] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>
  );

  const completedThisWeek = followUps.filter(
    (f) => f.completed_at && isAfter(new Date(f.completed_at), last7Days)
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Daily Digest</h1>
          <p className="text-muted-foreground">Your relationship health at a glance</p>
        </div>
        <Button onClick={handleRefresh} disabled={generating}>
          <RefreshCw className={`mr-2 h-4 w-4 ${generating ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Alerts Section */}
      {(overdueFollowUps.length > 0 || dormantContacts.length > 0) && (
        <Card className="border-amber-500/50 bg-amber-500/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
              <AlertCircle className="h-5 w-5" />
              Needs Attention
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {overdueFollowUps.length > 0 && (
              <div>
                <p className="font-medium mb-2">
                  {overdueFollowUps.length} overdue follow-up{overdueFollowUps.length !== 1 ? 's' : ''}
                </p>
                <div className="space-y-2">
                  {overdueFollowUps.slice(0, 3).map((f) => (
                    <div key={f.id} className="flex items-center justify-between text-sm">
                      <span>{f.task}</span>
                      <Badge variant="destructive">
                        {formatDistanceToNow(new Date(f.due_date!), { addSuffix: true })}
                      </Badge>
                    </div>
                  ))}
                  {overdueFollowUps.length > 3 && (
                    <Link href="/follow-ups" className="text-sm text-primary hover:underline">
                      View all {overdueFollowUps.length} overdue tasks
                    </Link>
                  )}
                </div>
              </div>
            )}
            {dormantContacts.length > 0 && (
              <div>
                <p className="font-medium mb-2">
                  {dormantContacts.length} dormant relationship{dormantContacts.length !== 1 ? 's' : ''}
                </p>
                <div className="flex flex-wrap gap-2">
                  {dormantContacts.slice(0, 5).map((c) => (
                    <Link key={c.id} href={`/contacts/${c.id}`}>
                      <Badge variant="outline" className="cursor-pointer hover:bg-muted">
                        {c.name}
                      </Badge>
                    </Link>
                  ))}
                  {dormantContacts.length > 5 && (
                    <Badge variant="secondary">+{dormantContacts.length - 5} more</Badge>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Contacts</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{contacts.length}</div>
            <p className="text-xs text-muted-foreground">
              {activeContacts.length} active this week
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Interactions (7d)</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{recentInteractions.length}</div>
            <p className="text-xs text-muted-foreground">
              {sentimentBreakdown.positive || 0} positive
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Tasks Completed</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{completedThisWeek}</div>
            <p className="text-xs text-muted-foreground">this week</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Upcoming</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{upcomingFollowUps.length}</div>
            <p className="text-xs text-muted-foreground">follow-ups this week</p>
          </CardContent>
        </Card>
      </div>

      {/* Relationship Health */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Relationship Strength</CardTitle>
            <CardDescription>Distribution of your contacts</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {(['close', 'warm', 'new', 'dormant'] as const).map((strength) => {
                const count = relationshipStrengthBreakdown[strength] || 0;
                const percentage = contacts.length > 0 ? (count / contacts.length) * 100 : 0;
                const colors = {
                  close: 'bg-green-500',
                  warm: 'bg-blue-500',
                  new: 'bg-purple-500',
                  dormant: 'bg-amber-500',
                };

                return (
                  <div key={strength}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm capitalize">{strength}</span>
                      <span className="text-sm text-muted-foreground">{count}</span>
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className={`h-full ${colors[strength]} transition-all`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Interaction Sentiment</CardTitle>
            <CardDescription>Mood of recent interactions</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {(['positive', 'neutral', 'negative'] as const).map((sentiment) => {
                const count = sentimentBreakdown[sentiment] || 0;
                const total = interactions.length;
                const percentage = total > 0 ? (count / total) * 100 : 0;
                const colors = {
                  positive: 'bg-green-500',
                  neutral: 'bg-gray-500',
                  negative: 'bg-red-500',
                };
                const icons = {
                  positive: TrendingUp,
                  neutral: ArrowRight,
                  negative: TrendingDown,
                };
                const Icon = icons[sentiment];

                return (
                  <div key={sentiment} className="flex items-center gap-4">
                    <Icon className={`h-4 w-4 ${sentiment === 'positive' ? 'text-green-500' : sentiment === 'negative' ? 'text-red-500' : 'text-gray-500'}`} />
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm capitalize">{sentiment}</span>
                        <span className="text-sm text-muted-foreground">{count}</span>
                      </div>
                      <div className="h-2 bg-muted rounded-full overflow-hidden">
                        <div
                          className={`h-full ${colors[sentiment]} transition-all`}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-4">
          <Link href="/contacts/new">
            <Button>Add New Contact</Button>
          </Link>
          <Link href="/contacts">
            <Button variant="outline">Browse Contacts</Button>
          </Link>
          <Link href="/follow-ups">
            <Button variant="outline">View All Follow-ups</Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
