import { useEffect, useState } from 'react';
import { apiRequest } from '../../utils/api';

export default function TeachersManager() {
  const [teachers, setTeachers] = useState([]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function loadTeachers() {
    setLoading(true);
    try {
      const data = await apiRequest('/admin/teachers');
      setTeachers(data.teachers || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTeachers();
  }, []);

  function resetForm() {
    setName('');
    setEmail('');
    setPassword('');
    setEditingId(null);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);

    try {
      const payload = { name, email };
      if (password) {
        payload.password = password;
      }

      if (editingId) {
        const data = await apiRequest(`/admin/teachers/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setSuccess(data.message);
      } else {
        const data = await apiRequest('/admin/teachers', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setSuccess(data.message);
      }

      resetForm();
      await loadTeachers();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function handleEdit(teacher) {
    setEditingId(teacher._id);
    setName(teacher.name);
    setEmail(teacher.email);
    setPassword('');
    setError('');
    setSuccess('');
  }

  async function handleDelete(teacher) {
    if (!window.confirm(`Delete teacher "${teacher.name}"?`)) return;
    setError('');
    setSuccess('');

    try {
      const data = await apiRequest(`/admin/teachers/${teacher._id}`, {
        method: 'DELETE',
      });
      setSuccess(data.message);
      if (editingId === teacher._id) resetForm();
      await loadTeachers();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="stack">
      <div className="card">
        <h2 className="section-title">
          {editingId ? 'Edit Teacher' : 'Add Teacher'}
        </h2>

        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        <form onSubmit={handleSubmit} className="grid-form">
          <div className="form-group">
            <label htmlFor="teacher-name">Full Name</label>
            <input
              id="teacher-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Er. Gursharan Saini"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="teacher-email">Email</label>
            <input
              id="teacher-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="teacher@college.edu"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="teacher-password">
              {editingId ? 'New Password (leave blank to keep)' : 'Password (min 6 chars)'}
            </label>
            <input
              id="teacher-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={editingId ? 'Optional' : 'Create password'}
              required={!editingId}
              minLength={editingId && !password ? undefined : 6}
            />
          </div>

          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Update' : 'Create Teacher'}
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
        <h2 className="section-title">All Teachers ({teachers.length})</h2>

        {loading ? (
          <p className="muted">Loading teachers...</p>
        ) : teachers.length === 0 ? (
          <p className="muted">No teachers created yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th style={{ width: '160px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {teachers.map((teacher) => (
                  <tr key={teacher._id}>
                    <td>{teacher.name}</td>
                    <td>{teacher.email}</td>
                    <td>
                      <div className="row-actions">
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => handleEdit(teacher)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(teacher)}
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
