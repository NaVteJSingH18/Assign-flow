import { useEffect, useState } from 'react';
import { apiRequest } from '../utils/api';
import SubmissionsView from '../components/teacher/SubmissionsView';

// Format an ISO date string for <input type="datetime-local" /> in local time
function toLocalDateTimeInput(dateValue) {
  if (!dateValue) return '';
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return '';
  const offsetMs = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offsetMs).toISOString().slice(0, 16);
}

export default function TeacherDashboard() {
  const [assignments, setAssignments] = useState([]);
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [selectedAssignmentId, setSelectedAssignmentId] = useState(null);

  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [classId, setClassId] = useState('');
  const [maxMarks, setMaxMarks] = useState('10');
  const [deadline, setDeadline] = useState('');
  const [description, setDescription] = useState('');
  const [instructions, setInstructions] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function loadData() {
    setLoading(true);
    try {
      const [assignmentsRes, optionsRes] = await Promise.all([
        apiRequest('/teacher/assignments'),
        apiRequest('/teacher/options'),
      ]);

      const classList = optionsRes.classes || [];
      const subjectList = optionsRes.subjects || [];

      setAssignments(assignmentsRes.assignments || []);
      setClasses(classList);
      setSubjects(subjectList);

      if (!editingId) {
        if (!classId && classList.length > 0) setClassId(classList[0]._id);
        if (!subjectId && subjectList.length > 0) setSubjectId(subjectList[0]._id);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function resetForm() {
    setTitle('');
    setDescription('');
    setInstructions('');
    setMaxMarks('10');
    setDeadline('');
    setClassId(classes.length > 0 ? classes[0]._id : '');
    setSubjectId(subjects.length > 0 ? subjects[0]._id : '');
    setEditingId(null);
    setShowForm(false);
  }

  function handleOpenCreate() {
    resetForm();
    setError('');
    setSuccess('');
    setShowForm(true);
  }

  function handleEdit(assignment) {
    setEditingId(assignment._id);
    setTitle(assignment.title);
    setDescription(assignment.description);
    setInstructions(assignment.instructions || '');
    setMaxMarks(String(assignment.maxMarks));
    setDeadline(toLocalDateTimeInput(assignment.deadline));
    setClassId(assignment.class?._id || '');
    setSubjectId(assignment.subject?._id || '');
    setError('');
    setSuccess('');
    setShowForm(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);

    try {
      const payload = {
        title,
        description,
        instructions,
        subjectId,
        classId,
        maxMarks: Number(maxMarks),
        deadline: new Date(deadline).toISOString(),
      };

      if (editingId) {
        const data = await apiRequest(`/teacher/assignments/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setSuccess(data.message);
      } else {
        const data = await apiRequest('/teacher/assignments', {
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

  async function handleDelete(assignment) {
    if (
      !window.confirm(
        `Delete "${assignment.title}"? Any student submissions for it will also be deleted.`
      )
    ) {
      return;
    }

    setError('');
    setSuccess('');

    try {
      const data = await apiRequest(`/teacher/assignments/${assignment._id}`, {
        method: 'DELETE',
      });
      setSuccess(data.message);
      if (editingId === assignment._id) resetForm();
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  if (selectedAssignmentId) {
    return (
      <div className="container">
        <SubmissionsView
          assignmentId={selectedAssignmentId}
          onBack={() => {
            setSelectedAssignmentId(null);
            loadData();
          }}
        />
      </div>
    );
  }

  return (
    <div className="container">
      <div className="section-header" style={{ marginBottom: '1.25rem' }}>
        <div>
          <h1 className="page-title">Teacher Dashboard</h1>
          <p className="muted">
            Create assignments, review submissions, and grade student work.
          </p>
        </div>

        {!showForm && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleOpenCreate}
            disabled={classes.length === 0 || subjects.length === 0}
          >
            + New Assignment
          </button>
        )}
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {(classes.length === 0 || subjects.length === 0) && !loading && (
        <div className="card" style={{ marginBottom: '1.25rem' }}>
          <p className="muted">
            Ask an administrator to create at least one Class and one Subject
            before creating assignments.
          </p>
        </div>
      )}

      {showForm && (
        <div className="card" style={{ marginBottom: '1.25rem' }}>
          <h2 className="section-title">
            {editingId ? 'Edit Assignment' : 'Create Assignment'}
          </h2>

          <form onSubmit={handleSubmit} className="form">
            <div className="grid-form">
              <div className="form-group">
                <label htmlFor="assign-title">Title</label>
                <input
                  id="assign-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. ER Diagram & Normalization"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="assign-subject">Subject</label>
                <select
                  id="assign-subject"
                  value={subjectId}
                  onChange={(e) => setSubjectId(e.target.value)}
                  required
                >
                  {subjects.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.code} - {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="assign-class">Class</label>
                <select
                  id="assign-class"
                  value={classId}
                  onChange={(e) => setClassId(e.target.value)}
                  required
                >
                  {classes.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="assign-marks">Max Marks</label>
                <input
                  id="assign-marks"
                  type="number"
                  min="1"
                  value={maxMarks}
                  onChange={(e) => setMaxMarks(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="assign-deadline">Deadline</label>
                <input
                  id="assign-deadline"
                  type="datetime-local"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="assign-desc">Description</label>
              <textarea
                id="assign-desc"
                rows="3"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what students need to complete..."
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="assign-instructions">
                Instructions (optional)
              </label>
              <textarea
                id="assign-instructions"
                rows="2"
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="Formatting rules, file naming guidelines, etc."
              />
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving
                  ? 'Saving...'
                  : editingId
                  ? 'Update Assignment'
                  : 'Create Assignment'}
              </button>
              <button
                type="button"
                className="btn btn-outline"
                onClick={resetForm}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="card">
        <h2 className="section-title">
          My Assignments ({assignments.length})
        </h2>

        {loading ? (
          <p className="muted">Loading assignments...</p>
        ) : assignments.length === 0 ? (
          <p className="muted">
            No assignments created yet. Click "+ New Assignment" to create one.
          </p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Subject</th>
                  <th>Class</th>
                  <th>Deadline</th>
                  <th>Max Marks</th>
                  <th>Submissions</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {assignments.map((item) => {
                  const isPast = new Date(item.deadline) < new Date();
                  return (
                    <tr key={item._id}>
                      <td>
                        <strong>{item.title}</strong>
                      </td>
                      <td>
                        {item.subject?.code} - {item.subject?.name}
                      </td>
                      <td>{item.class?.name}</td>
                      <td>
                        <div>{new Date(item.deadline).toLocaleString()}</div>
                        {isPast && (
                          <span className="badge badge-muted">Closed</span>
                        )}
                      </td>
                      <td>{item.maxMarks}</td>
                      <td>
                        {item.submittedCount} / {item.totalStudents}
                      </td>
                      <td>
                        <div className="row-actions">
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => setSelectedAssignmentId(item._id)}
                          >
                            Submissions
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => handleEdit(item)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDelete(item)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
