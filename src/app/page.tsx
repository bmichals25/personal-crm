'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Users, CheckSquare, AlertCircle, Clock, Plus } from 'lucide-react';
import { Contact, FollowUp } from '@/types/database';
import { formatDistanceToNow } from 'date-fns';

export default function Dashboard() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [followUps, setFollowUps] = useState<FollowUp[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const [contactsRes, followUpsRes] = await Promise.all([
          fetch('/api/contacts'),
          fetch('/api/follow-ups?status=todo'),
        ]);

        if (contactsRes.ok) setContacts(await contactsRes.json());
        if (followUpsRes.ok) setFollowUps(await followUpsRes.json());
      } catch (error) {
        console.error('Failed to fetch data:', error);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  const dormantContacts = contacts.filter((c) => {
    if (!c.last_interaction_date) return true;
    const daysSince = (Date.now() - new Date(c.last_interaction_date).getTime()) / (1000 * 60 * 60 * 24);
    return daysSince > 30;
  });

  const overdueFollowUps = followUps.filter((f) => {
    if (!f.due_date) return false;
    return new Date(f.due_date) < new Date();
  });

  const recentContacts = contacts.slice(0, 5);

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
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <Link href="/contacts/new">
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Add Contact
          </Button>
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Contacts</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{contacts.length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Follow-ups</CardTitle>
            <CheckSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{followUps.length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Overdue</CardTitle>
            <AlertCircle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">{overdueFollowUps.length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Dormant Contacts</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{dormantContacts.length}</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Due Follow-ups</CardTitle>
            <CardDescription>Tasks that need your attention</CardDescription>
          </CardHeader>
          <CardContent>
            {followUps.length === 0 ? (
              <p className="text-muted-foreground text-sm">No pending follow-ups</p>
            ) : (
              <div className="space-y-3">
                {followUps.slice(0, 5).map((followUp) => (
                  <div key={followUp.id} className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{followUp.task}</p>
                      {followUp.due_date && (
                        <p className="text-xs text-muted-foreground">
                          Due {formatDistanceToNow(new Date(followUp.due_date), { addSuffix: true })}
                        </p>
                      )}
                    </div>
                    <Badge variant={followUp.priority === 'high' ? 'destructive' : 'secondary'}>
                      {followUp.priority}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Contacts</CardTitle>
            <CardDescription>Recently added or updated</CardDescription>
          </CardHeader>
          <CardContent>
            {recentContacts.length === 0 ? (
              <p className="text-muted-foreground text-sm">No contacts yet</p>
            ) : (
              <div className="space-y-3">
                {recentContacts.map((contact) => (
                  <Link
                    key={contact.id}
                    href={`/contacts/${contact.id}`}
                    className="flex items-center justify-between hover:bg-muted/50 rounded-lg p-2 -m-2"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">{contact.name}</p>
                      <p className="text-xs text-muted-foreground truncate">
                        {contact.company && contact.role
                          ? `${contact.role} at ${contact.company}`
                          : contact.company || contact.role || 'No details'}
                      </p>
                    </div>
                    <Badge variant="outline">{contact.relationship_strength}</Badge>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {dormantContacts.length > 0 && (
        <Card className="border-amber-500/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-amber-500" />
              Relationships Need Attention
            </CardTitle>
            <CardDescription>
              These contacts have not been contacted in over 30 days
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {dormantContacts.slice(0, 8).map((contact) => (
                <Link key={contact.id} href={`/contacts/${contact.id}`}>
                  <Badge variant="outline" className="cursor-pointer hover:bg-muted">
                    {contact.name}
                  </Badge>
                </Link>
              ))}
              {dormantContacts.length > 8 && (
                <Badge variant="secondary">+{dormantContacts.length - 8} more</Badge>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
