import { useEffect, useState } from 'react';
import { apiRequest } from '../../utils/api';

function GradingRow({ item, maxMarks, onGraded, onError }) {
  const [marks, setMarks] = useState(
    item.marks !== null && item.marks !== undefined ? String(item.marks) : ''
  );
  const [feedback, setFeedback] = useState(item.feedback || '');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');

  async function handleSave(e) {
    e.preventDefault();
    onError('');
    setSavedNotice('');
    setSaving(true);

    try {
      const data = await apiRequest(`/teacher/submissions/${item._id}/grade`, {
        method: 'PUT',
        body: JSON.stringify({ marks, feedback }),
      });
      setSavedNotice('Saved');
      onGraded(item._id, data.submission.marks, data.submission.feedback);
    } catch (err) {
      onError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDownload() {
    onError('');
    try {
      const data = await apiRequest(
        `/teacher/submissions/${item._id}/download`
      );
      window.open(data.url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      onError(err.message);
    }
  }

  return (
    <tr>
      <td>
        <div>
          <strong>{item.student?.name}</strong>
        </div>
        <div className="muted" style={{ fontSize: '0.82rem' }}>
          {item.student?.email}
        </div>
      </td>
      <td>
        <div style={{ fontSize: '0.9rem', marginBottom: '0.25rem' }}>
          {item.fileName}
        </div>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={handleDownload}
        >
          Download
        </button>
      </td>
      <td>{new Date(item.submittedAt).toLocaleString()}</td>
      <td>
        <form onSubmit={handleSave} className="grade-form">
          <input
            type="number"
            min="0"
            max={maxMarks}
            step="0.5"
            value={marks}
            onChange={(e) => {
              setMarks(e.target.value);
              setSavedNotice('');
            }}
            placeholder={`0-${maxMarks}`}
            required
            className="grade-input"
          />
          <input
            type="text"
            value={feedback}
            onChange={(e) => {
              setFeedback(e.target.value);
              setSavedNotice('');
            }}
            placeholder="Feedback (optional)"
            className="feedback-input"
          />
          <button
            type="submit"
            className="btn btn-primary btn-sm"
            disabled={saving}
          >
            {saving ? 'Saving...' : item.marks !== null ? 'Update' : 'Save'}
          </button>
          {savedNotice && <span className="saved-text">{savedNotice}</span>}
        </form>
      </td>
    </tr>
  );
}

export default function SubmissionsView({ assignmentId, onBack }) {
  const [assignment, setAssignment] = useState(null);
  const [submitted, setSubmitted] = useState([]);
  const [pending, setPending] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadSubmissions() {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest(
        `/teacher/assignments/${assignmentId}/submissions`
      );
      setAssignment(data.assignment);
      setSubmitted(data.submitted || []);
      setPending(data.pending || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSubmissions();
  }, [assignmentId]);

  function handleGraded(submissionId, marks, feedback) {
    setSubmitted((prev) =>
      prev.map((item) =>
        item._id === submissionId ? { ...item, marks, feedback } : item
      )
    );
  }

  return (
    <div className="stack">
      <div className="card">
        <div className="section-header" style={{ marginBottom: '0.5rem' }}>
          <div>
            <h2 className="section-title" style={{ marginBottom: '0.25rem' }}>
              {assignment ? assignment.title : 'Submissions'}
            </h2>
            {assignment && (
              <p className="muted">
                {assignment.subject?.code} - {assignment.subject?.name} |{' '}
                {assignment.class?.name} | Max Marks: {assignment.maxMarks} |
                Deadline: {new Date(assignment.deadline).toLocaleString()}
              </p>
            )}
          </div>
          <button type="button" className="btn btn-outline" onClick={onBack}>
            Back to Assignments
          </button>
        </div>

        {error && (
          <div className="alert alert-error" style={{ marginTop: '0.75rem' }}>
            {error}
          </div>
        )}
      </div>

      {loading ? (
        <div className="card">
          <p className="muted">Loading submissions...</p>
        </div>
      ) : (
        <>
          <div className="card">
            <h3 className="section-title">
              Submitted ({submitted.length})
            </h3>
            {submitted.length === 0 ? (
              <p className="muted">No students have submitted yet.</p>
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>File</th>
                      <th>Submitted At</th>
                      <th>Marks & Feedback</th>
                    </tr>
                  </thead>
                  <tbody>
                    {submitted.map((item) => (
                      <GradingRow
                        key={item._id}
                        item={item}
                        maxMarks={assignment?.maxMarks || 100}
                        onGraded={handleGraded}
                        onError={setError}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="card">
            <h3 className="section-title">Pending ({pending.length})</h3>
            {pending.length === 0 ? (
              <p className="muted">All students in this class have submitted.</p>
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Student Name</th>
                      <th>Email</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pending.map((student) => (
                      <tr key={student._id}>
                        <td>{student.name}</td>
                        <td>{student.email}</td>
                        <td>
                          <span className="badge badge-warning">Pending</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
