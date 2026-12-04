import { useState } from 'react';
import ClassesManager from '../components/admin/ClassesManager';
import SubjectsManager from '../components/admin/SubjectsManager';
import TeachersManager from '../components/admin/TeachersManager';
import StudentsManager from '../components/admin/StudentsManager';

const TABS = [
  { id: 'classes', label: 'Classes' },
  { id: 'subjects', label: 'Subjects' },
  { id: 'teachers', label: 'Teachers' },
  { id: 'students', label: 'Students' },
];

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('classes');
  const [classesRefreshKey, setClassesRefreshKey] = useState(0);

  return (
    <div className="container">
      <div className="dashboard-header">
        <h1 className="page-title">Admin Dashboard</h1>
        <p className="muted">
          Manage classes, subjects, teachers, and students.
        </p>
      </div>

      <div className="tabs">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'classes' && (
        <ClassesManager
          onClassesChanged={() => setClassesRefreshKey((k) => k + 1)}
        />
      )}
      {activeTab === 'subjects' && <SubjectsManager />}
      {activeTab === 'teachers' && <TeachersManager />}
      {activeTab === 'students' && (
        <StudentsManager refreshKey={classesRefreshKey} />
      )}
    </div>
  );
}
