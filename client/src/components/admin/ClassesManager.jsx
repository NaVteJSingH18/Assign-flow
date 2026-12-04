import { useEffect, useState } from 'react';
import { apiRequest } from '../../utils/api';

export default function ClassesManager({ onClassesChanged }) {
  const [classes, setClasses] = useState([]);
  const [name, setName] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function loadClasses() {
    setLoading(true);
    try {
      const data = await apiRequest('/admin/classes');
      setClasses(data.classes || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadClasses();
  }, []);

  function resetForm() {
    setName('');
    setEditingId(null);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);

    try {
      if (editingId) {
        const data = await apiRequest(`/admin/classes/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify({ name }),
        });
        setSuccess(data.message);
      } else {
        const data = await apiRequest('/admin/classes', {
          method: 'POST',
          body: JSON.stringify({ name }),
        });
        setSuccess(data.message);
      }

      resetForm();
      await loadClasses();
      if (onClassesChanged) onClassesChanged();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function handleEdit(cls) {
    setEditingId(cls._id);
    setName(cls.name);
    setError('');
    setSuccess('');
  }

  async function handleDelete(cls) {
    if (!window.confirm(`Delete class "${cls.name}"?`)) return;
    setError('');
    setSuccess('');

    try {
      const data = await apiRequest(`/admin/classes/${cls._id}`, {
        method: 'DELETE',
      });
      setSuccess(data.message);
      if (editingId === cls._id) resetForm();
      await loadClasses();
      if (onClassesChanged) onClassesChanged();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="stack">
      <div className="card">
        <h2 className="section-title">
          {editingId ? 'Edit Class' : 'Add Class'}
        </h2>

        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        <form onSubmit={handleSubmit} className="inline-form">
          <div className="form-group" style={{ flex: 1 }}>
            <label htmlFor="class-name">Class Name</label>
            <input
              id="class-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. CSE 5th Sem"
              required
            />
          </div>

          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Update' : 'Add Class'}
            </button>
            {editingId && (
              <button
                type="button"
                className="btn btn-outline"
                onClick={resetForm}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="card">
        <h2 className="section-title">All Classes ({classes.length})</h2>

        {loading ? (
          <p className="muted">Loading classes...</p>
        ) : classes.length === 0 ? (
          <p className="muted">No classes created yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Class Name</th>
                  <th style={{ width: '160px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {classes.map((cls) => (
                  <tr key={cls._id}>
                    <td>{cls.name}</td>
                    <td>
                      <div className="row-actions">
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => handleEdit(cls)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(cls)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
