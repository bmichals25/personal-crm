'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { CheckCircle2, Circle, Clock, AlertCircle, Trash2 } from 'lucide-react';
import { FollowUp } from '@/types/database';
import { formatDistanceToNow, format, isPast, isToday, isTomorrow, isThisWeek } from 'date-fns';

type FilterStatus = 'all' | 'todo' | 'done' | 'overdue';
type FilterPriority = 'all' | 'high' | 'medium' | 'low';

export default function FollowUpsPage() {
  const [followUps, setFollowUps] = useState<FollowUp[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('todo');
  const [filterPriority, setFilterPriority] = useState<FilterPriority>('all');

  useEffect(() => {
    async function fetchFollowUps() {
      try {
        const res = await fetch('/api/follow-ups');
        if (res.ok) {
          setFollowUps(await res.json());
        }
      } catch (error) {
        console.error('Failed to fetch follow-ups:', error);
      } finally {
        setLoading(false);
      }
    }
    fetchFollowUps();
  }, []);

  const handleToggle = async (followUp: FollowUp) => {
    const newStatus = followUp.status === 'done' ? 'todo' : 'done';
    try {
      const res = await fetch(`/api/follow-ups/${followUp.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        const updated = await res.json();
        setFollowUps(followUps.map((f) => (f.id === followUp.id ? updated : f)));
      }
    } catch (error) {
      console.error('Failed to update follow-up:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this follow-up?')) return;
    try {
      const res = await fetch(`/api/follow-ups/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setFollowUps(followUps.filter((f) => f.id !== id));
      }
    } catch (error) {
      console.error('Failed to delete follow-up:', error);
    }
  };

  const filteredFollowUps = followUps.filter((f) => {
    const isOverdue = f.due_date && isPast(new Date(f.due_date)) && f.status !== 'done';

    if (filterStatus === 'todo' && f.status === 'done') return false;
    if (filterStatus === 'done' && f.status !== 'done') return false;
    if (filterStatus === 'overdue' && !isOverdue) return false;

    if (filterPriority !== 'all' && f.priority !== filterPriority) return false;

    return true;
  });

  const groupFollowUps = (items: FollowUp[]) => {
    const groups: Record<string, FollowUp[]> = {
      overdue: [],
      today: [],
      tomorrow: [],
      thisWeek: [],
      later: [],
      noDue: [],
      completed: [],
    };

    items.forEach((f) => {
      if (f.status === 'done') {
        groups.completed.push(f);
      } else if (!f.due_date) {
        groups.noDue.push(f);
      } else {
        const dueDate = new Date(f.due_date);
        if (isPast(dueDate) && !isToday(dueDate)) {
          groups.overdue.push(f);
        } else if (isToday(dueDate)) {
          groups.today.push(f);
        } else if (isTomorrow(dueDate)) {
          groups.tomorrow.push(f);
        } else if (isThisWeek(dueDate)) {
          groups.thisWeek.push(f);
        } else {
          groups.later.push(f);
        }
      }
    });

    return groups;
  };

  const groups = groupFollowUps(filteredFollowUps);

  const groupLabels: Record<string, { label: string; icon: typeof Clock; variant: 'destructive' | 'default' | 'secondary' }> = {
    overdue: { label: 'Overdue', icon: AlertCircle, variant: 'destructive' },
    today: { label: 'Today', icon: Clock, variant: 'default' },
    tomorrow: { label: 'Tomorrow', icon: Clock, variant: 'secondary' },
    thisWeek: { label: 'This Week', icon: Clock, variant: 'secondary' },
    later: { label: 'Later', icon: Clock, variant: 'secondary' },
    noDue: { label: 'No Due Date', icon: Circle, variant: 'secondary' },
    completed: { label: 'Completed', icon: CheckCircle2, variant: 'secondary' },
  };

  const stats = {
    total: followUps.filter((f) => f.status !== 'done').length,
    overdue: followUps.filter((f) => f.due_date && isPast(new Date(f.due_date)) && f.status !== 'done').length,
    dueToday: followUps.filter((f) => f.due_date && isToday(new Date(f.due_date)) && f.status !== 'done').length,
    completed: followUps.filter((f) => f.status === 'done').length,
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Follow-ups</h1>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Active Tasks</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
          </CardContent>
        </Card>
        <Card className={stats.overdue > 0 ? 'border-destructive' : ''}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Overdue</CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${stats.overdue > 0 ? 'text-destructive' : ''}`}>
              {stats.overdue}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Due Today</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.dueToday}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Completed</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-muted-foreground">{stats.completed}</div>
          </CardContent>
        </Card>
      </div>

      <div className="flex gap-4">
        <Select value={filterStatus} onValueChange={(v) => setFilterStatus(v as FilterStatus)}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="todo">Active</SelectItem>
            <SelectItem value="done">Completed</SelectItem>
            <SelectItem value="overdue">Overdue</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filterPriority} onValueChange={(v) => setFilterPriority(v as FilterPriority)}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Priority" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Priorities</SelectItem>
            <SelectItem value="high">High</SelectItem>
            <SelectItem value="medium">Medium</SelectItem>
            <SelectItem value="low">Low</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {filteredFollowUps.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <CheckCircle2 className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground text-center">
              {filterStatus === 'todo'
                ? 'All caught up! No pending follow-ups.'
                : 'No follow-ups match your filters'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {(['overdue', 'today', 'tomorrow', 'thisWeek', 'later', 'noDue', 'completed'] as const).map(
            (groupKey) => {
              const items = groups[groupKey];
              if (!items?.length) return null;

              const { label, icon: Icon, variant } = groupLabels[groupKey];

              return (
                <div key={groupKey}>
                  <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
                    <Icon className={`h-5 w-5 ${variant === 'destructive' ? 'text-destructive' : ''}`} />
                    {label}
                    <Badge variant={variant}>{items.length}</Badge>
                  </h2>
                  <div className="space-y-2">
                    {items.map((followUp) => (
                      <Card key={followUp.id} className={followUp.status === 'done' ? 'opacity-60' : ''}>
                        <CardContent className="flex items-center gap-4 py-4">
                          <button
                            onClick={() => handleToggle(followUp)}
                            className="flex-shrink-0"
                          >
                            {followUp.status === 'done' ? (
                              <CheckCircle2 className="h-5 w-5 text-primary" />
                            ) : (
                              <Circle className="h-5 w-5 text-muted-foreground hover:text-primary" />
                            )}
                          </button>
                          <div className="flex-1 min-w-0">
                            <p className={`font-medium ${followUp.status === 'done' ? 'line-through' : ''}`}>
                              {followUp.task}
                            </p>
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              {followUp.contact_id && (
                                <Link
                                  href={`/contacts/${followUp.contact_id}`}
                                  className="hover:text-primary"
                                >
                                  View contact
                                </Link>
                              )}
                              {followUp.due_date && (
                                <span>
                                  Due {format(new Date(followUp.due_date), 'MMM d, yyyy')}
                                  {isPast(new Date(followUp.due_date)) &&
                                    followUp.status !== 'done' &&
                                    !isToday(new Date(followUp.due_date)) && (
                                      <span className="text-destructive ml-1">
                                        ({formatDistanceToNow(new Date(followUp.due_date), { addSuffix: true })})
                                      </span>
                                    )}
                                </span>
                              )}
                            </div>
                          </div>
                          <Badge variant={followUp.priority === 'high' ? 'destructive' : 'secondary'}>
                            {followUp.priority}
                          </Badge>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(followUp.id)}
                            className="text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              );
            }
          )}
        </div>
      )}
    </div>
  );
}
