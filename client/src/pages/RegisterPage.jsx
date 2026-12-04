import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiRequest } from '../utils/api';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [classId, setClassId] = useState('');
  const [classes, setClasses] = useState([]);
  const [loadingClasses, setLoadingClasses] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { saveAuth } = useAuth();
  const navigate = useNavigate();

  // Fetch available classes for the student registration dropdown
  useEffect(() => {
    apiRequest('/auth/classes')
      .then((data) => {
        setClasses(data.classes || []);
        if (data.classes?.length > 0) {
          setClassId(data.classes[0]._id);
        }
      })
      .catch((err) => {
        setError(err.message);
      })
      .finally(() => {
        setLoadingClasses(false);
      });
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    if (!trimmedName) {
      setError('Full name is required');
      return;
    }
    if (!trimmedEmail) {
      setError('Email is required');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long');
      return;
    }

    setSubmitting(true);

    try {
      const data = await apiRequest('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name: trimmedName,
          email: trimmedEmail,
          password,
          classId,
        }),
      });

      saveAuth(data.token, data.user);
      navigate('/student');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-wrapper">
      <div className="card auth-card">
        <h1 className="page-title">Student Registration</h1>
        <p className="muted" style={{ marginBottom: '1.25rem' }}>
          Create your student account and select your class.
        </p>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="form">
          <div className="form-group">
            <label htmlFor="name">Full Name</label>
            <input
              id="name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Munish Kumar Sood"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="student@college.edu"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password (min 6 characters)</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Create a password"
              minLength={6}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="classId">Class</label>
            {loadingClasses ? (
              <p className="muted">Loading classes...</p>
            ) : classes.length === 0 ? (
              <p className="muted">
                No classes available yet. Ask an admin to create classes first.
              </p>
            ) : (
              <select
                id="classId"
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
            )}
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-full"
            disabled={submitting || classes.length === 0}
          >
            {submitting ? 'Creating account...' : 'Register'}
          </button>
        </form>

        <p className="auth-footer muted">
          Already have an account? <Link to="/login">Login here</Link>
        </p>
      </div>
    </div>
  );
}
