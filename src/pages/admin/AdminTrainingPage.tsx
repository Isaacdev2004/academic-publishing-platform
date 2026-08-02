import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Search } from 'lucide-react';
import {
  adminCreateTrainingEvent,
  adminCreateTrainingResource,
  adminDeleteTrainingEvent,
  adminDeleteTrainingResource,
  adminFetchTrainingEvents,
  adminFetchTrainingResources,
  adminUpdateTrainingEvent,
  adminUpdateTrainingResource,
  emptyTrainingEventForm,
  emptyTrainingResourceForm,
} from '../../services/adminContentService';
import { useContent } from '../../context/ContentContext';
import { TrainingEvent, TrainingResource } from '../../types';
import LoadingSpinner from '../../components/LoadingSpinner';
import {
  AdminAlert,
  AdminModal,
  inputClassName,
  labelClassName,
  slugifyId,
} from '../../components/admin/AdminUi';

type Tab = 'events' | 'resources';

const eventTypeLabels: Record<TrainingEvent['type'], string> = {
  webinar: 'Webinar',
  workshop: 'Workshop',
  seminar: 'Seminar',
  course: 'Course',
};

const resourceTypeLabels: Record<TrainingResource['type'], string> = {
  pdf: 'PDF',
  video: 'Video',
  slides: 'Slides',
};

const AdminTrainingPage: React.FC = () => {
  const { refresh } = useContent();
  const [activeTab, setActiveTab] = useState<Tab>('events');
  const [events, setEvents] = useState<TrainingEvent[]>([]);
  const [resources, setResources] = useState<TrainingResource[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [eventForm, setEventForm] = useState(emptyTrainingEventForm());
  const [resourceForm, setResourceForm] = useState(emptyTrainingResourceForm());
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const loadData = async () => {
    setIsLoading(true);
    setError('');
    try {
      const [eventsData, resourcesData] = await Promise.all([
        adminFetchTrainingEvents(),
        adminFetchTrainingResources(),
      ]);
      setEvents(eventsData);
      setResources(resourcesData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load training content');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return events;
    return events.filter(
      (e) =>
        e.title.toLowerCase().includes(q) ||
        e.description.toLowerCase().includes(q) ||
        e.location.toLowerCase().includes(q)
    );
  }, [events, searchQuery]);

  const filteredResources = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return resources;
    return resources.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q)
    );
  }, [resources, searchQuery]);

  const openCreateEvent = () => {
    setEditingId(null);
    setEventForm(emptyTrainingEventForm());
    setSaveError('');
    setModalOpen(true);
  };

  const openEditEvent = (event: TrainingEvent) => {
    setEditingId(event.id);
    setEventForm({
      id: event.id,
      title: event.title,
      type: event.type,
      date: event.date,
      time: event.time,
      location: event.location,
      description: event.description,
      registrationUrl: event.registrationUrl ?? '',
    });
    setSaveError('');
    setModalOpen(true);
  };

  const openCreateResource = () => {
    setEditingId(null);
    setResourceForm(emptyTrainingResourceForm());
    setSaveError('');
    setModalOpen(true);
  };

  const openEditResource = (resource: TrainingResource) => {
    setEditingId(resource.id);
    setResourceForm({
      id: resource.id,
      title: resource.title,
      type: resource.type,
      description: resource.description,
      downloadUrl: resource.downloadUrl ?? '',
      videoUrl: resource.videoUrl ?? '',
    });
    setSaveError('');
    setModalOpen(true);
  };

  const handleDeleteEvent = async (event: TrainingEvent) => {
    if (!window.confirm(`Delete "${event.title}"?`)) return;
    try {
      await adminDeleteTrainingEvent(event.id);
      setEvents((prev) => prev.filter((e) => e.id !== event.id));
      await refresh();
      setSuccessMessage('Event deleted.');
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete event');
    }
  };

  const handleDeleteResource = async (resource: TrainingResource) => {
    if (!window.confirm(`Delete "${resource.title}"?`)) return;
    try {
      await adminDeleteTrainingResource(resource.id);
      setResources((prev) => prev.filter((r) => r.id !== resource.id));
      await refresh();
      setSuccessMessage('Resource deleted.');
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete resource');
    }
  };

  const handleEventSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveError('');
    const payload = {
      ...eventForm,
      id: eventForm.id || slugifyId(eventForm.title, 'te'),
      registrationUrl: eventForm.registrationUrl || undefined,
    };
    try {
      if (editingId) {
        const updated = await adminUpdateTrainingEvent(editingId, payload);
        setEvents((prev) => prev.map((ev) => (ev.id === updated.id ? updated : ev)));
        setSuccessMessage('Event updated.');
      } else {
        const created = await adminCreateTrainingEvent(payload);
        setEvents((prev) => [created, ...prev]);
        setSuccessMessage('Event created.');
      }
      await refresh();
      setModalOpen(false);
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save event');
    } finally {
      setIsSaving(false);
    }
  };

  const handleResourceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveError('');
    const payload = {
      ...resourceForm,
      id: resourceForm.id || slugifyId(resourceForm.title, 'tr'),
      downloadUrl: resourceForm.downloadUrl || undefined,
      videoUrl: resourceForm.videoUrl || undefined,
    };
    try {
      if (editingId) {
        const updated = await adminUpdateTrainingResource(editingId, payload);
        setResources((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
        setSuccessMessage('Resource updated.');
      } else {
        const created = await adminCreateTrainingResource(payload);
        setResources((prev) => [created, ...prev]);
        setSuccessMessage('Resource created.');
      }
      await refresh();
      setModalOpen(false);
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save resource');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) return <LoadingSpinner message="Loading training content..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-['Playfair_Display'] text-2xl font-bold text-[#1A3A5C]">Training</h2>
          <p className="text-gray-600 text-sm">Manage training events and downloadable resources.</p>
        </div>
        <button
          type="button"
          onClick={activeTab === 'events' ? openCreateEvent : openCreateResource}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#C8922A] text-white rounded-lg hover:bg-[#B07E25]"
        >
          <Plus className="w-4 h-4" /> Add {activeTab === 'events' ? 'Event' : 'Resource'}
        </button>
      </div>

      <AdminAlert type="success" message={successMessage} />
      <AdminAlert type="error" message={error} />

      <div className="flex gap-2 border-b border-gray-200">
        <button
          type="button"
          onClick={() => { setActiveTab('events'); setSearchQuery(''); }}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'events'
              ? 'border-[#C8922A] text-[#1A3A5C]'
              : 'border-transparent text-gray-500 hover:text-[#1A3A5C]'
          }`}
        >
          Events ({events.length})
        </button>
        <button
          type="button"
          onClick={() => { setActiveTab('resources'); setSearchQuery(''); }}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'resources'
              ? 'border-[#C8922A] text-[#1A3A5C]'
              : 'border-transparent text-gray-500 hover:text-[#1A3A5C]'
          }`}
        >
          Resources ({resources.length})
        </button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
        <input
          type="text"
          placeholder={activeTab === 'events' ? 'Search events...' : 'Search resources...'}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className={`${inputClassName} pl-10`}
        />
      </div>

      {activeTab === 'events' ? (
        <div className="bg-white rounded-lg shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F9F8F6] border-b">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold text-[#1A3A5C]">Title</th>
                  <th className="text-left px-4 py-3 font-semibold text-[#1A3A5C]">Type</th>
                  <th className="text-left px-4 py-3 font-semibold text-[#1A3A5C]">Date</th>
                  <th className="text-left px-4 py-3 font-semibold text-[#1A3A5C]">Location</th>
                  <th className="text-right px-4 py-3 font-semibold text-[#1A3A5C]">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filteredEvents.length > 0 ? (
                  filteredEvents.map((event) => (
                    <tr key={event.id} className="hover:bg-[#F9F8F6]/50">
                      <td className="px-4 py-3 font-medium text-[#1A3A5C]">{event.title}</td>
                      <td className="px-4 py-3 text-gray-600 capitalize">{eventTypeLabels[event.type]}</td>
                      <td className="px-4 py-3 text-gray-600">{event.date}</td>
                      <td className="px-4 py-3 text-gray-600 capitalize">{event.location}</td>
                      <td className="px-4 py-3 text-right space-x-2">
                        <button type="button" onClick={() => openEditEvent(event)} className="p-2 text-[#1A3A5C] hover:bg-gray-100 rounded">
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button type="button" onClick={() => handleDeleteEvent(event)} className="p-2 text-red-600 hover:bg-red-50 rounded">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="px-4 py-12 text-center text-gray-500">No events found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F9F8F6] border-b">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold text-[#1A3A5C]">Title</th>
                  <th className="text-left px-4 py-3 font-semibold text-[#1A3A5C]">Type</th>
                  <th className="text-left px-4 py-3 font-semibold text-[#1A3A5C]">Description</th>
                  <th className="text-right px-4 py-3 font-semibold text-[#1A3A5C]">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filteredResources.length > 0 ? (
                  filteredResources.map((resource) => (
                    <tr key={resource.id} className="hover:bg-[#F9F8F6]/50">
                      <td className="px-4 py-3 font-medium text-[#1A3A5C]">{resource.title}</td>
                      <td className="px-4 py-3 text-gray-600">{resourceTypeLabels[resource.type]}</td>
                      <td className="px-4 py-3 text-gray-600 max-w-xs truncate">{resource.description}</td>
                      <td className="px-4 py-3 text-right space-x-2">
                        <button type="button" onClick={() => openEditResource(resource)} className="p-2 text-[#1A3A5C] hover:bg-gray-100 rounded">
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button type="button" onClick={() => handleDeleteResource(resource)} className="p-2 text-red-600 hover:bg-red-50 rounded">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="px-4 py-12 text-center text-gray-500">No resources found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {modalOpen && activeTab === 'events' && (
        <AdminModal title={editingId ? 'Edit Event' : 'Add Event'} onClose={() => setModalOpen(false)} wide>
          <AdminAlert type="error" message={saveError} />
          <form onSubmit={handleEventSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
            {!editingId && (
              <div>
                <label className={labelClassName}>ID (slug)</label>
                <input
                  className={inputClassName}
                  value={eventForm.id}
                  onChange={(e) => setEventForm({ ...eventForm, id: e.target.value })}
                  placeholder="Auto-generated from title if empty"
                />
              </div>
            )}
            <div>
              <label className={labelClassName}>Title *</label>
              <input className={inputClassName} required value={eventForm.title} onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })} />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClassName}>Type</label>
                <select className={inputClassName} value={eventForm.type} onChange={(e) => setEventForm({ ...eventForm, type: e.target.value as TrainingEvent['type'] })}>
                  {Object.entries(eventTypeLabels).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClassName}>Date *</label>
                <input type="date" className={inputClassName} required value={eventForm.date} onChange={(e) => setEventForm({ ...eventForm, date: e.target.value })} />
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClassName}>Time *</label>
                <input className={inputClassName} required value={eventForm.time} onChange={(e) => setEventForm({ ...eventForm, time: e.target.value })} />
              </div>
              <div>
                <label className={labelClassName}>Location *</label>
                <input className={inputClassName} required value={eventForm.location} onChange={(e) => setEventForm({ ...eventForm, location: e.target.value })} placeholder="online or physical address" />
              </div>
            </div>
            <div>
              <label className={labelClassName}>Description *</label>
              <textarea className={inputClassName} required rows={3} value={eventForm.description} onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })} />
            </div>
            <div>
              <label className={labelClassName}>Registration URL</label>
              <input className={inputClassName} value={eventForm.registrationUrl ?? ''} onChange={(e) => setEventForm({ ...eventForm, registrationUrl: e.target.value })} />
            </div>
            <button type="submit" disabled={isSaving} className="w-full py-2.5 bg-[#C8922A] text-white font-medium rounded-lg disabled:opacity-50">
              {isSaving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Event'}
            </button>
          </form>
        </AdminModal>
      )}

      {modalOpen && activeTab === 'resources' && (
        <AdminModal title={editingId ? 'Edit Resource' : 'Add Resource'} onClose={() => setModalOpen(false)} wide>
          <AdminAlert type="error" message={saveError} />
          <form onSubmit={handleResourceSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
            {!editingId && (
              <div>
                <label className={labelClassName}>ID (slug)</label>
                <input
                  className={inputClassName}
                  value={resourceForm.id}
                  onChange={(e) => setResourceForm({ ...resourceForm, id: e.target.value })}
                  placeholder="Auto-generated from title if empty"
                />
              </div>
            )}
            <div>
              <label className={labelClassName}>Title *</label>
              <input className={inputClassName} required value={resourceForm.title} onChange={(e) => setResourceForm({ ...resourceForm, title: e.target.value })} />
            </div>
            <div>
              <label className={labelClassName}>Type</label>
              <select className={inputClassName} value={resourceForm.type} onChange={(e) => setResourceForm({ ...resourceForm, type: e.target.value as TrainingResource['type'] })}>
                {Object.entries(resourceTypeLabels).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClassName}>Description *</label>
              <textarea className={inputClassName} required rows={3} value={resourceForm.description} onChange={(e) => setResourceForm({ ...resourceForm, description: e.target.value })} />
            </div>
            <div>
              <label className={labelClassName}>Download URL</label>
              <input className={inputClassName} value={resourceForm.downloadUrl ?? ''} onChange={(e) => setResourceForm({ ...resourceForm, downloadUrl: e.target.value })} />
            </div>
            <div>
              <label className={labelClassName}>Video URL</label>
              <input className={inputClassName} value={resourceForm.videoUrl ?? ''} onChange={(e) => setResourceForm({ ...resourceForm, videoUrl: e.target.value })} />
            </div>
            <button type="submit" disabled={isSaving} className="w-full py-2.5 bg-[#C8922A] text-white font-medium rounded-lg disabled:opacity-50">
              {isSaving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Resource'}
            </button>
          </form>
        </AdminModal>
      )}
    </div>
  );
};

export default AdminTrainingPage;
