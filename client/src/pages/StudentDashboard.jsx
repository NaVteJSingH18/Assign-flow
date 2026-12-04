import { useEffect, useState } from 'react';
import { apiRequest } from '../utils/api';
import { useAuth } from '../context/AuthContext';

const ALLOWED_EXTENSIONS = ['.pdf', '.docx', '.zip'];
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

function getStatusBadgeClass(status) {
  switch (status) {
    case 'Graded':
      return 'badge badge-success';
    case 'Submitted':
      return 'badge badge-role';
    case 'Overdue':
      return 'badge badge-danger';
    default:
      return 'badge badge-warning';
  }
}

function AssignmentCard({ item, onSubmitted }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const isPastDeadline = new Date() > new Date(item.deadline);
  const submission = item.submission;

  function handleFileChange(e) {
    setError('');
    setSuccess('');
    const file = e.target.files?.[0];
    if (!file) {
      setSelectedFile(null);
      return;
    }

    const lowerName = file.name.toLowerCase();
    const hasValidExt = ALLOWED_EXTENSIONS.some((ext) =>
      lowerName.endsWith(ext)
    );

    if (!hasValidExt) {
      setError('Only PDF, DOCX, and ZIP files are allowed.');
      e.target.value = '';
      setSelectedFile(null);
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError('File is too large. Maximum allowed size is 10 MB.');
      e.target.value = '';
      setSelectedFile(null);
      return;
    }

    setSelectedFile(file);
  }

  async function handleUpload(e) {
    e.preventDefault();
    if (!selectedFile) {
      setError('Please choose a PDF, DOCX, or ZIP file first.');
      return;
    }

    setError('');
    setSuccess('');
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);

      const data = await apiRequest(`/student/assignments/${item._id}/submit`, {
        method: 'POST',
        body: formData,
      });

      setSuccess(data.message);
      setSelectedFile(null);
      e.target.reset();
      await onSubmitted();
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  }

  async function handleDownload() {
    if (!submission) return;
    setError('');
    setDownloading(true);

    try {
      const data = await apiRequest(
        `/student/submissions/${submission._id}/download`
      );
      window.open(data.url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setError(err.message);
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="card assignment-card">
      <div className="assignment-card-header">
        <div>
          <h2 className="assignment-title">{item.title}</h2>
          <p className="muted">
            {item.subject?.code} - {item.subject?.name} | Teacher:{' '}
            {item.teacher?.name}
          </p>
        </div>
        <span className={getStatusBadgeClass(item.status)}>{item.status}</span>
      </div>

      <div className="assignment-meta">
        <span>
          <strong>Deadline:</strong> {new Date(item.deadline).toLocaleString()}
        </span>
        <span>
          <strong>Max Marks:</strong> {item.maxMarks}
        </span>
      </div>

      <p className="assignment-desc">{item.description}</p>

      {item.instructions && (
        <div className="instructions-box">
          <strong>Instructions:</strong> {item.instructions}
        </div>
      )}

      {error && (
        <div className="alert alert-error" style={{ marginTop: '0.75rem', marginBottom: 0 }}>
          {error}
        </div>
      )}
      {success && (
        <div className="alert alert-success" style={{ marginTop: '0.75rem', marginBottom: 0 }}>
          {success}
        </div>
      )}

      {submission && (
        <div className="submission-box">
          <div className="submission-info">
            <div>
              <strong>Submitted file:</strong> {submission.fileName}
            </div>
            <div className="muted" style={{ fontSize: '0.85rem' }}>
              Uploaded on {new Date(submission.submittedAt).toLocaleString()}
            </div>
          </div>

          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={handleDownload}
            disabled={downloading}
          >
            {downloading ? 'Preparing link...' : 'Download My File'}
          </button>
        </div>
      )}

      {item.status === 'Graded' && submission && (
        <div className="grade-box">
          <div>
            <strong>Marks:</strong> {submission.marks} / {item.maxMarks}
          </div>
          {submission.feedback && (
            <div style={{ marginTop: '0.25rem' }}>
              <strong>Feedback:</strong> {submission.feedback}
            </div>
          )}
        </div>
      )}

      {!isPastDeadline ? (
        <form onSubmit={handleUpload} className="upload-form">
          <div className="form-group" style={{ flex: 1 }}>
            <label htmlFor={`file-${item._id}`}>
              {submission
                ? 'Replace submission (PDF, DOCX, ZIP - max 10 MB)'
                : 'Upload submission (PDF, DOCX, ZIP - max 10 MB)'}
            </label>
            <input
              id={`file-${item._id}`}
              type="file"
              accept=".pdf,.docx,.zip"
              onChange={handleFileChange}
            />
          </div>
          <button
            type="submit"
            className="btn btn-primary btn-sm"
            disabled={uploading || !selectedFile}
          >
            {uploading
              ? 'Uploading...'
              : submission
              ? 'Replace File'
              : 'Submit Assignment'}
          </button>
        </form>
      ) : (
        <p className="muted" style={{ marginTop: '0.75rem', fontSize: '0.88rem' }}>
          Deadline has passed.{' '}
          {submission
            ? 'Replacing the submission is closed.'
            : 'Submissions are closed.'}
        </p>
      )}
    </div>
  );
}

export default function StudentDashboard() {
  const { user } = useAuth();
  const [assignments, setAssignments] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadAssignments() {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/student/assignments');
      setAssignments(data.assignments || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAssignments();
  }, []);

  const filteredAssignments =
    statusFilter === 'All'
      ? assignments
      : assignments.filter((a) => a.status === statusFilter);

  return (
    <div className="container">
      <div className="section-header" style={{ marginBottom: '1.25rem' }}>
        <div>
          <h1 className="page-title">Student Dashboard</h1>
          <p className="muted">
            Class: <strong>{user?.class?.name || 'Not assigned'}</strong>
          </p>
        </div>

        <div className="filter-group">
          <label htmlFor="status-filter" className="muted">
            Status:
          </label>
          <select
            id="status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All ({assignments.length})</option>
            <option value="Pending">Pending</option>
            <option value="Submitted">Submitted</option>
            <option value="Graded">Graded</option>
            <option value="Overdue">Overdue</option>
          </select>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="card">
          <p className="muted">Loading assignments...</p>
        </div>
      ) : filteredAssignments.length === 0 ? (
        <div className="card">
          <p className="muted">
            {assignments.length === 0
              ? 'No assignments posted for your class yet.'
              : `No assignments with status "${statusFilter}".`}
          </p>
        </div>
      ) : (
        <div className="stack">
          {filteredAssignments.map((item) => (
            <AssignmentCard
              key={item._id}
              item={item}
              onSubmitted={loadAssignments}
            />
          ))}
        </div>
      )}
    </div>
  );
}
