import { useEffect, useState } from 'react';
import { apiRequest } from '../../utils/api';

export default function SubjectsManager() {
  const [subjects, setSubjects] = useState([]);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function loadSubjects() {
    setLoading(true);
    try {
      const data = await apiRequest('/admin/subjects');
      setSubjects(data.subjects || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSubjects();
  }, []);

  function resetForm() {
    setName('');
    setCode('');
    setEditingId(null);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);

    try {
      if (editingId) {
        const data = await apiRequest(`/admin/subjects/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify({ name, code }),
        });
        setSuccess(data.message);
      } else {
        const data = await apiRequest('/admin/subjects', {
          method: 'POST',
          body: JSON.stringify({ name, code }),
        });
        setSuccess(data.message);
      }

      resetForm();
      await loadSubjects();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function handleEdit(subject) {
    setEditingId(subject._id);
    setName(subject.name);
    setCode(subject.code);
    setError('');
    setSuccess('');
  }

  async function handleDelete(subject) {
    if (!window.confirm(`Delete subject "${subject.code} - ${subject.name}"?`)) {
      return;
    }
    setError('');
    setSuccess('');

    try {
      const data = await apiRequest(`/admin/subjects/${subject._id}`, {
        method: 'DELETE',
      });
      setSuccess(data.message);
      if (editingId === subject._id) resetForm();
      await loadSubjects();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="stack">
      <div className="card">
        <h2 className="section-title">
          {editingId ? 'Edit Subject' : 'Add Subject'}
        </h2>

        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        <form onSubmit={handleSubmit} className="inline-form">
          <div className="form-group" style={{ width: '180px' }}>
            <label htmlFor="subject-code">Subject Code</label>
            <input
              id="subject-code"
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="e.g. CS501"
              required
            />
          </div>

          <div className="form-group" style={{ flex: 1 }}>
            <label htmlFor="subject-name">Subject Name</label>
            <input
              id="subject-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Database Management Systems"
              required
            />
          </div>

          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Update' : 'Add Subject'}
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
        <h2 className="section-title">All Subjects ({subjects.length})</h2>

        {loading ? (
          <p className="muted">Loading subjects...</p>
        ) : subjects.length === 0 ? (
          <p className="muted">No subjects created yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Subject Name</th>
                  <th style={{ width: '160px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {subjects.map((subj) => (
                  <tr key={subj._id}>
                    <td>
                      <strong>{subj.code}</strong>
                    </td>
                    <td>{subj.name}</td>
                    <td>
                      <div className="row-actions">
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => handleEdit(subj)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(subj)}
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
