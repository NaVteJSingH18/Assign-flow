import { useEffect, useState } from 'react';
import { apiRequest } from '../../utils/api';

export default function StudentsManager({ refreshKey }) {
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [filterClassId, setFilterClassId] = useState('');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [classId, setClassId] = useState('');
  const [editingId, setEditingId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function loadData(selectedFilter = filterClassId) {
    setLoading(true);
    try {
      const studentUrl = selectedFilter
        ? `/admin/students?classId=${selectedFilter}`
        : '/admin/students';

      const [studentsRes, classesRes] = await Promise.all([
        apiRequest(studentUrl),
        apiRequest('/admin/classes'),
      ]);

      const classList = classesRes.classes || [];
      setStudents(studentsRes.students || []);
      setClasses(classList);

      if (!editingId && classList.length > 0 && !classId) {
        setClassId(classList[0]._id);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [refreshKey]);

  function resetForm() {
    setName('');
    setEmail('');
    setPassword('');
    setClassId(classes.length > 0 ? classes[0]._id : '');
    setEditingId(null);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);

    try {
      const payload = { name, email, classId };
      if (password) {
        payload.password = password;
      }

      if (editingId) {
        const data = await apiRequest(`/admin/students/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setSuccess(data.message);
      } else {
        const data = await apiRequest('/admin/students', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setSuccess(data.message);
      }

      resetForm();
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function handleEdit(student) {
    setEditingId(student._id);
    setName(student.name);
    setEmail(student.email);
    setClassId(student.class?._id || '');
    setPassword('');
    setError('');
    setSuccess('');
  }

  async function handleDelete(student) {
    if (!window.confirm(`Delete student "${student.name}"?`)) return;
    setError('');
    setSuccess('');

    try {
      const data = await apiRequest(`/admin/students/${student._id}`, {
        method: 'DELETE',
      });
      setSuccess(data.message);
      if (editingId === student._id) resetForm();
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  function handleFilterChange(e) {
    const val = e.target.value;
    setFilterClassId(val);
    loadData(val);
  }

  return (
    <div className="stack">
      <div className="card">
        <h2 className="section-title">
          {editingId ? 'Edit Student' : 'Add Student'}
        </h2>

        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        {classes.length === 0 ? (
          <p className="muted">
            Create at least one class in the Classes tab before adding students.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="grid-form">
            <div className="form-group">
              <label htmlFor="student-name">Full Name</label>
              <input
                id="student-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Gaurav Heer"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="student-email">Email</label>
              <input
                id="student-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@college.edu"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="student-class">Class</label>
              <select
                id="student-class"
                value={classId}
                onChange={(e) => setClassId(e.target.value)}
                required
              >
                {classes.map((cls) => (
                  <option key={cls._id} value={cls._id}>
                    {cls.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="student-password">
                {editingId ? 'New Password (optional)' : 'Password (min 6 chars)'}
              </label>
              <input
                id="student-password"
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
                {saving ? 'Saving...' : editingId ? 'Update' : 'Add Student'}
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
        )}
      </div>

      <div className="card">
        <div className="section-header">
          <h2 className="section-title" style={{ marginBottom: 0 }}>
            All Students ({students.length})
          </h2>

          <div className="filter-group">
            <label htmlFor="filter-class" className="muted">
              Filter by class:
            </label>
            <select
              id="filter-class"
              value={filterClassId}
              onChange={handleFilterChange}
            >
              <option value="">All Classes</option>
              {classes.map((cls) => (
                <option key={cls._id} value={cls._id}>
                  {cls.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <p className="muted">Loading students...</p>
        ) : students.length === 0 ? (
          <p className="muted">No students found.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Class</th>
                  <th style={{ width: '160px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {students.map((student) => (
                  <tr key={student._id}>
                    <td>{student.name}</td>
                    <td>{student.email}</td>
                    <td>{student.class?.name || '—'}</td>
                    <td>
                      <div className="row-actions">
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => handleEdit(student)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(student)}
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
