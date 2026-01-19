'use client';

import { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  ArrowLeft,
  Edit,
  Trash2,
  Plus,
  Phone,
  Mail,
  Building,
  Briefcase,
  Calendar,
  MessageSquare,
} from 'lucide-react';
import { Contact, Interaction, FollowUp, InteractionType } from '@/types/database';
import { formatDistanceToNow, format } from 'date-fns';

export default function ContactDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [contact, setContact] = useState<Contact | null>(null);
  const [interactions, setInteractions] = useState<Interaction[]>([]);
  const [followUps, setFollowUps] = useState<FollowUp[]>([]);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [showAddInteraction, setShowAddInteraction] = useState(false);
  const [showAddFollowUp, setShowAddFollowUp] = useState(false);

  const [editForm, setEditForm] = useState<Partial<Contact>>({});
  const [interactionForm, setInteractionForm] = useState({
    type: 'meeting' as InteractionType,
    notes: '',
    sentiment: 'neutral',
  });
  const [followUpForm, setFollowUpForm] = useState({
    task: '',
    due_date: '',
    priority: 'medium',
  });

  useEffect(() => {
    async function fetchData() {
      try {
        const [contactRes, interactionsRes, followUpsRes] = await Promise.all([
          fetch(`/api/contacts/${id}`),
          fetch(`/api/interactions?contact_id=${id}`),
          fetch(`/api/follow-ups?contact_id=${id}`),
        ]);

        if (contactRes.ok) {
          const contactData = await contactRes.json();
          setContact(contactData);
          setEditForm(contactData);
        }
        if (interactionsRes.ok) setInteractions(await interactionsRes.json());
        if (followUpsRes.ok) setFollowUps(await followUpsRes.json());
      } catch (error) {
        console.error('Failed to fetch data:', error);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [id]);

  const handleSaveContact = async () => {
    try {
      const res = await fetch(`/api/contacts/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm),
      });
      if (res.ok) {
        setContact(await res.json());
        setIsEditing(false);
      }
    } catch (error) {
      console.error('Failed to update contact:', error);
    }
  };

  const handleDeleteContact = async () => {
    if (!confirm('Are you sure you want to delete this contact?')) return;
    try {
      const res = await fetch(`/api/contacts/${id}`, { method: 'DELETE' });
      if (res.ok) {
        router.push('/contacts');
      }
    } catch (error) {
      console.error('Failed to delete contact:', error);
    }
  };

  const handleAddInteraction = async () => {
    try {
      const res = await fetch('/api/interactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...interactionForm, contact_id: id }),
      });
      if (res.ok) {
        const newInteraction = await res.json();
        setInteractions([newInteraction, ...interactions]);
        setShowAddInteraction(false);
        setInteractionForm({ type: 'meeting', notes: '', sentiment: 'neutral' });
      }
    } catch (error) {
      console.error('Failed to add interaction:', error);
    }
  };

  const handleAddFollowUp = async () => {
    try {
      const res = await fetch('/api/follow-ups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...followUpForm, contact_id: id }),
      });
      if (res.ok) {
        const newFollowUp = await res.json();
        setFollowUps([newFollowUp, ...followUps]);
        setShowAddFollowUp(false);
        setFollowUpForm({ task: '', due_date: '', priority: 'medium' });
      }
    } catch (error) {
      console.error('Failed to add follow-up:', error);
    }
  };

  const handleToggleFollowUp = async (followUp: FollowUp) => {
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

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!contact) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <p className="text-muted-foreground">Contact not found</p>
        <Link href="/contacts">
          <Button variant="outline">Back to Contacts</Button>
        </Link>
      </div>
    );
  }

  const interactionIcons: Record<InteractionType, typeof Phone> = {
    meeting: Calendar,
    call: Phone,
    email: Mail,
    message: MessageSquare,
    event: Calendar,
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/contacts">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <h1 className="text-3xl font-bold flex-1">{contact.name}</h1>
        <Button variant="outline" size="icon" onClick={() => setIsEditing(true)}>
          <Edit className="h-4 w-4" />
        </Button>
        <Button variant="outline" size="icon" onClick={handleDeleteContact}>
          <Trash2 className="h-4 w-4 text-destructive" />
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <div className="md:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Contact Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {isEditing ? (
                <div className="space-y-4">
                  <Input
                    placeholder="Name"
                    value={editForm.name || ''}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  />
                  <div className="grid grid-cols-2 gap-4">
                    <Input
                      placeholder="Company"
                      value={editForm.company || ''}
                      onChange={(e) => setEditForm({ ...editForm, company: e.target.value })}
                    />
                    <Input
                      placeholder="Role"
                      value={editForm.role || ''}
                      onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <Input
                      placeholder="Email"
                      type="email"
                      value={editForm.email || ''}
                      onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                    />
                    <Input
                      placeholder="Phone"
                      value={editForm.phone || ''}
                      onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                    />
                  </div>
                  <Textarea
                    placeholder="Notes"
                    value={editForm.notes || ''}
                    onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                  />
                  <Select
                    value={editForm.relationship_strength}
                    onValueChange={(value) =>
                      setEditForm({ ...editForm, relationship_strength: value as Contact['relationship_strength'] })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Relationship strength" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="new">New</SelectItem>
                      <SelectItem value="warm">Warm</SelectItem>
                      <SelectItem value="close">Close</SelectItem>
                      <SelectItem value="dormant">Dormant</SelectItem>
                    </SelectContent>
                  </Select>
                  <div className="flex gap-2">
                    <Button onClick={handleSaveContact}>Save</Button>
                    <Button variant="outline" onClick={() => setIsEditing(false)}>
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {contact.company && (
                    <div className="flex items-center gap-2">
                      <Building className="h-4 w-4 text-muted-foreground" />
                      <span>{contact.company}</span>
                    </div>
                  )}
                  {contact.role && (
                    <div className="flex items-center gap-2">
                      <Briefcase className="h-4 w-4 text-muted-foreground" />
                      <span>{contact.role}</span>
                    </div>
                  )}
                  {contact.email && (
                    <div className="flex items-center gap-2">
                      <Mail className="h-4 w-4 text-muted-foreground" />
                      <a href={`mailto:${contact.email}`} className="text-primary hover:underline">
                        {contact.email}
                      </a>
                    </div>
                  )}
                  {contact.phone && (
                    <div className="flex items-center gap-2">
                      <Phone className="h-4 w-4 text-muted-foreground" />
                      <a href={`tel:${contact.phone}`} className="text-primary hover:underline">
                        {contact.phone}
                      </a>
                    </div>
                  )}
                  {contact.notes && (
                    <div className="pt-2 border-t">
                      <p className="text-sm text-muted-foreground">{contact.notes}</p>
                    </div>
                  )}
                  {contact.tags && contact.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-2">
                      {contact.tags.map((tag) => (
                        <Badge key={tag} variant="outline">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Interactions</CardTitle>
                <CardDescription>History of your interactions</CardDescription>
              </div>
              <Dialog open={showAddInteraction} onOpenChange={setShowAddInteraction}>
                <DialogTrigger asChild>
                  <Button size="sm">
                    <Plus className="h-4 w-4 mr-1" />
                    Log Interaction
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Log Interaction</DialogTitle>
                    <DialogDescription>Record a new interaction with {contact.name}</DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <Select
                      value={interactionForm.type}
                      onValueChange={(value) =>
                        setInteractionForm({ ...interactionForm, type: value as InteractionType })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="meeting">Meeting</SelectItem>
                        <SelectItem value="call">Call</SelectItem>
                        <SelectItem value="email">Email</SelectItem>
                        <SelectItem value="message">Message</SelectItem>
                        <SelectItem value="event">Event</SelectItem>
                      </SelectContent>
                    </Select>
                    <Textarea
                      placeholder="Notes about the interaction..."
                      value={interactionForm.notes}
                      onChange={(e) => setInteractionForm({ ...interactionForm, notes: e.target.value })}
                    />
                    <Select
                      value={interactionForm.sentiment}
                      onValueChange={(value) => setInteractionForm({ ...interactionForm, sentiment: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Sentiment" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="positive">Positive</SelectItem>
                        <SelectItem value="neutral">Neutral</SelectItem>
                        <SelectItem value="negative">Negative</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <DialogFooter>
                    <Button onClick={handleAddInteraction}>Save</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              {interactions.length === 0 ? (
                <p className="text-sm text-muted-foreground">No interactions logged yet</p>
              ) : (
                <div className="space-y-4">
                  {interactions.map((interaction) => {
                    const Icon = interactionIcons[interaction.type];
                    return (
                      <div key={interaction.id} className="flex gap-3 pb-4 border-b last:border-0">
                        <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center">
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-medium capitalize">{interaction.type}</span>
                            <Badge
                              variant={
                                interaction.sentiment === 'positive'
                                  ? 'default'
                                  : interaction.sentiment === 'negative'
                                    ? 'destructive'
                                    : 'secondary'
                              }
                              className="text-xs"
                            >
                              {interaction.sentiment}
                            </Badge>
                          </div>
                          {interaction.notes && (
                            <p className="text-sm text-muted-foreground mt-1">{interaction.notes}</p>
                          )}
                          <p className="text-xs text-muted-foreground mt-1">
                            {formatDistanceToNow(new Date(interaction.interaction_date), { addSuffix: true })}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Relationship</CardTitle>
            </CardHeader>
            <CardContent>
              <Badge
                variant={contact.relationship_strength === 'dormant' ? 'destructive' : 'default'}
                className="capitalize"
              >
                {contact.relationship_strength}
              </Badge>
              {contact.last_interaction_date && (
                <p className="text-sm text-muted-foreground mt-2">
                  Last contact:{' '}
                  {formatDistanceToNow(new Date(contact.last_interaction_date), { addSuffix: true })}
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-base">Follow-ups</CardTitle>
              <Dialog open={showAddFollowUp} onOpenChange={setShowAddFollowUp}>
                <DialogTrigger asChild>
                  <Button size="sm" variant="outline">
                    <Plus className="h-4 w-4" />
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add Follow-up</DialogTitle>
                    <DialogDescription>Create a task for {contact.name}</DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <Input
                      placeholder="Task description"
                      value={followUpForm.task}
                      onChange={(e) => setFollowUpForm({ ...followUpForm, task: e.target.value })}
                    />
                    <Input
                      type="date"
                      value={followUpForm.due_date}
                      onChange={(e) => setFollowUpForm({ ...followUpForm, due_date: e.target.value })}
                    />
                    <Select
                      value={followUpForm.priority}
                      onValueChange={(value) => setFollowUpForm({ ...followUpForm, priority: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Priority" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="high">High</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="low">Low</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <DialogFooter>
                    <Button onClick={handleAddFollowUp}>Add</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              {followUps.length === 0 ? (
                <p className="text-sm text-muted-foreground">No follow-ups</p>
              ) : (
                <div className="space-y-2">
                  {followUps.map((followUp) => (
                    <div
                      key={followUp.id}
                      className={`flex items-start gap-2 p-2 rounded-lg ${
                        followUp.status === 'done' ? 'opacity-50' : ''
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={followUp.status === 'done'}
                        onChange={() => handleToggleFollowUp(followUp)}
                        className="mt-1"
                      />
                      <div className="flex-1 min-w-0">
                        <p
                          className={`text-sm ${followUp.status === 'done' ? 'line-through' : ''}`}
                        >
                          {followUp.task}
                        </p>
                        {followUp.due_date && (
                          <p className="text-xs text-muted-foreground">
                            Due {format(new Date(followUp.due_date), 'MMM d')}
                          </p>
                        )}
                      </div>
                      <Badge
                        variant={followUp.priority === 'high' ? 'destructive' : 'secondary'}
                        className="text-xs"
                      >
                        {followUp.priority}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
