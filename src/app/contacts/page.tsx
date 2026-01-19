'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Plus, Search, User } from 'lucide-react';
import { Contact } from '@/types/database';

export default function ContactsPage() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    async function fetchContacts() {
      try {
        const res = await fetch('/api/contacts');
        if (res.ok) {
          setContacts(await res.json());
        }
      } catch (error) {
        console.error('Failed to fetch contacts:', error);
      } finally {
        setLoading(false);
      }
    }
    fetchContacts();
  }, []);

  const filteredContacts = contacts.filter((contact) => {
    const searchLower = search.toLowerCase();
    return (
      contact.name.toLowerCase().includes(searchLower) ||
      contact.company?.toLowerCase().includes(searchLower) ||
      contact.role?.toLowerCase().includes(searchLower) ||
      contact.tags?.some((tag) => tag.toLowerCase().includes(searchLower))
    );
  });

  const groupedContacts = filteredContacts.reduce(
    (acc, contact) => {
      const strength = contact.relationship_strength;
      if (!acc[strength]) acc[strength] = [];
      acc[strength].push(contact);
      return acc;
    },
    {} as Record<string, Contact[]>
  );

  const strengthOrder = ['close', 'warm', 'new', 'dormant'];
  const strengthLabels: Record<string, string> = {
    close: 'Close Relationships',
    warm: 'Warm Contacts',
    new: 'New Connections',
    dormant: 'Needs Attention',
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
        <h1 className="text-3xl font-bold">Contacts</h1>
        <Link href="/contacts/new">
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Add Contact
          </Button>
        </Link>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search contacts by name, company, role, or tags..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-10"
        />
      </div>

      {filteredContacts.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <User className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground text-center">
              {search ? 'No contacts match your search' : 'No contacts yet'}
            </p>
            {!search && (
              <Link href="/contacts/new" className="mt-4">
                <Button variant="outline">Add your first contact</Button>
              </Link>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-8">
          {strengthOrder.map((strength) => {
            const contactsInGroup = groupedContacts[strength];
            if (!contactsInGroup?.length) return null;

            return (
              <div key={strength}>
                <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                  {strengthLabels[strength]}
                  <Badge variant="secondary">{contactsInGroup.length}</Badge>
                </h2>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {contactsInGroup.map((contact) => (
                    <Link key={contact.id} href={`/contacts/${contact.id}`}>
                      <Card className="hover:bg-muted/50 transition-colors cursor-pointer h-full">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-base">{contact.name}</CardTitle>
                          <CardDescription>
                            {contact.company && contact.role
                              ? `${contact.role} at ${contact.company}`
                              : contact.company || contact.role || 'No details'}
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          {contact.tags && contact.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {contact.tags.slice(0, 3).map((tag) => (
                                <Badge key={tag} variant="outline" className="text-xs">
                                  {tag}
                                </Badge>
                              ))}
                              {contact.tags.length > 3 && (
                                <Badge variant="outline" className="text-xs">
                                  +{contact.tags.length - 3}
                                </Badge>
                              )}
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
