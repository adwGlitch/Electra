import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, User, CheckCircle2, AlertTriangle, ArrowLeft, Trophy, Settings, Plus, Edit2, Trash2, Save, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { questions as defaultQuestions } from './data';
import { db } from './firebase';
import { collection, onSnapshot, doc, getDoc, setDoc, deleteDoc, updateDoc } from 'firebase/firestore';

function Admin() {
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [error, setError] = useState(false);
  const [results, setResults] = useState([]);
  
  const [activeTab, setActiveTab] = useState('leaderboard'); // 'leaderboard', 'questions'
  const [questions, setQuestions] = useState([]);
  
  // Edit Question State
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (!isAuthenticated) return;

    // Listen to live results
    const unsubscribeResults = onSnapshot(collection(db, "quizResults"), (snapshot) => {
      const liveResults = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      liveResults.sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        const timeA = a.totalTime !== undefined ? a.totalTime : 999;
        const timeB = b.totalTime !== undefined ? b.totalTime : 999;
        return timeA - timeB;
      });
      setResults(liveResults);
    }, (error) => {
      console.error("Error fetching results", error);
    });

    // Listen to live questions
    const unsubscribeQuestions = onSnapshot(doc(db, "system", "questions"), (docSnap) => {
      if (docSnap.exists() && docSnap.data().questions) {
        setQuestions(docSnap.data().questions);
      } else {
        setQuestions(defaultQuestions);
      }
    });

    return () => {
      unsubscribeResults();
      unsubscribeQuestions();
    };
  }, [isAuthenticated]);

  const handleLogin = (e) => {
    e.preventDefault();
    if (password === 'admin123') {
      setIsAuthenticated(true);
      setError(false);
    } else {
      setError(true);
    }
  };

  const calculateGrade = (score, total) => {
    const percentage = (score / total) * 100;
    if (percentage >= 80) return <span style={{ color: 'var(--correct-green)' }}>Excellent</span>;
    if (percentage >= 60) return <span style={{ color: 'var(--primary-blue)' }}>Good</span>;
    if (percentage >= 40) return <span style={{ color: 'var(--primary-blue)' }}>Average</span>;
    return <span style={{ color: 'var(--wrong-red)' }}>Needs Imprv.</span>;
  };

  // Questions Management Logic
  const saveQuestionsToStorage = async (newQuestions) => {
    try {
      await setDoc(doc(db, "system", "questions"), { questions: newQuestions });
      setQuestions(newQuestions);
    } catch(e) {
      console.error("Error saving questions to DB", e);
    }
  };

  const handleEditClick = (q) => {
    setEditingId(q.id);
    setEditForm({ ...q });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditForm(null);
  };

  const handleSaveEdit = () => {
    if (!editForm.question.trim() || editForm.options.some(o => !o.trim())) return;
    const newQuestions = questions.map(q => q.id === editingId ? editForm : q);
    saveQuestionsToStorage(newQuestions);
    setEditingId(null);
    setEditForm(null);
  };

  const handleDeleteQuestion = (id) => {
    if (window.confirm("Are you sure you want to delete this question?")) {
      const newQuestions = questions.filter(q => q.id !== id);
      saveQuestionsToStorage(newQuestions);
    }
  };

  const handleAddNewQuestion = () => {
    const newId = questions.length > 0 ? Math.max(...questions.map(q => q.id)) + 1 : 1;
    const newQ = { id: newId, question: "New Question Text", options: ["Option A", "Option B", "Option C", "Option D"], correctAnswer: 0 };
    const newQuestions = [...questions, newQ];
    saveQuestionsToStorage(newQuestions);
    setEditingId(newId);
    setEditForm(newQ);
    // Scroll to bottom
    setTimeout(() => {
      document.querySelector('.admin-content')?.scrollTo(0, 9999);
    }, 100);
  };

  const handleKickParticipant = async (id) => {
    if (window.confirm("Are you sure you want to delete this participant's record?")) {
      try {
        await deleteDoc(doc(db, "quizResults", id));
        setResults(results.filter(r => r.id !== id));
      } catch (e) {
        console.error("Error deleting participant", e);
      }
    }
  };

  const exportToCSV = () => {
    const headers = "Rank,Name,College,Department,Score,Total Questions,Reaction Time (s),Status\n";
    const rows = filteredResults.map((r, i) => `${i+1},"${r.name}","${r.college}","${r.department}",${r.score},${r.totalQuestions},${r.totalTime || 'N/A'},${r.cheated ? 'Disqualified' : 'Clean'}`).join('\n');
    const csvContent = "data:text/csv;charset=utf-8," + headers + rows;
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "ElectraQuest_Results.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
  
  const filteredResults = results.filter(r => 
    r.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    r.department.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.college.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (!isAuthenticated) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%', maxWidth: '400px' }}>
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-panel"
          style={{ padding: '3rem 2rem', width: '100%', textAlign: 'center', position: 'relative' }}
        >
          <button onClick={() => navigate('/')} style={{ position: 'absolute', top: '15px', left: '15px', background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}>
            <ArrowLeft size={20} />
          </button>

          <Lock size={48} color="var(--primary-blue)" style={{ margin: '0 auto 20px', filter: 'drop-shadow(0 0 10px var(--primary-blue))' }} />
          <h2 style={{ fontSize: '1.5rem', marginBottom: '20px', color: 'var(--text-main)' }}>ADMIN PORTAL</h2>
          
          <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            <input 
              type="password" 
              placeholder="Enter Admin Password"
              value={password} 
              onChange={e => setPassword(e.target.value)}
              style={{ width: '100%', padding: '12px', background: 'rgba(0,0,0,0.05)', border: `1px solid ${error ? 'var(--wrong-red)' : 'var(--border-color)'}`, borderRadius: '6px', color: 'var(--text-main)', outline: 'none', textAlign: 'center' }}
            />
            {error && <p style={{ color: 'var(--wrong-red)', fontSize: '0.8rem', margin: 0 }}>Access Denied.</p>}
            <button type="submit" className="btn" style={{ borderColor: 'var(--primary-blue)', color: 'var(--primary-blue)' }}>AUTHENTICATE</button>
          </form>
        </motion.div>
      </div>
    );
  }

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="glass-panel admin-content"
      style={{ padding: '2rem', width: '95%', maxWidth: '1000px', maxHeight: '90vh', overflowY: 'auto', zIndex: 10 }}
    >
      <div className="flex-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(0,0,0,0.1)', paddingBottom: '20px', marginBottom: '20px', flexWrap: 'wrap', gap: '15px' }}>
        <h2 className="orbitron" style={{ display: 'flex', alignItems: 'center', color: 'var(--primary-blue)', m: 0 }}>
          ADMIN DASHBOARD
        </h2>
        <div style={{ display: 'flex', gap: '15px' }}>
          <button 
            onClick={() => setActiveTab('leaderboard')} 
            className={`btn ${activeTab === 'leaderboard' ? 'selected' : ''}`} 
            style={{ padding: '8px 16px', fontSize: '0.8rem', borderColor: activeTab === 'leaderboard' ? 'var(--primary-blue)' : 'var(--border-color)', color: activeTab === 'leaderboard' ? 'var(--primary-blue)' : 'var(--text-secondary)' }}
          >
            <Trophy size={16} style={{ marginRight: '5px', display: 'inline-flex', verticalAlign: 'middle' }} /> LEADERBOARD
          </button>
          <button 
            onClick={() => setActiveTab('questions')} 
            className={`btn ${activeTab === 'questions' ? 'selected' : ''}`}
            style={{ padding: '8px 16px', fontSize: '0.8rem', borderColor: activeTab === 'questions' ? 'var(--primary-blue)' : 'var(--border-color)', color: activeTab === 'questions' ? 'var(--primary-blue)' : 'var(--text-secondary)' }}
          >
            <Settings size={16} style={{ marginRight: '5px', display: 'inline-flex', verticalAlign: 'middle' }} /> MANAGE QUESTIONS
          </button>
          <button onClick={() => navigate('/')} className="btn" style={{ padding: '8px 16px', fontSize: '0.8rem', borderColor: 'var(--wrong-red)', color: 'var(--wrong-red)' }}>
            EXIT
          </button>
        </div>
      </div>

      {activeTab === 'leaderboard' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px', marginBottom: '10px' }}>
            <div className="glass-panel" style={{ padding: '20px', textAlign: 'center', borderTop: '3px solid var(--primary-blue)' }}>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '5px' }}>Total Registrations</p>
              <h3 style={{ fontSize: '2rem', color: 'var(--text-main)', m: 0 }}>{results.length}</h3>
            </div>
            <div className="glass-panel" style={{ padding: '20px', textAlign: 'center', borderTop: '3px solid var(--wrong-red)' }}>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '5px' }}>Disqualified Users</p>
              <h3 style={{ fontSize: '2rem', color: 'var(--wrong-red)', m: 0 }}>{results.filter(r => r.cheated).length}</h3>
            </div>
            <div className="glass-panel" style={{ padding: '20px', textAlign: 'center', borderTop: '3px solid var(--correct-green)' }}>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '5px' }}>Average Score</p>
              <h3 style={{ fontSize: '2rem', color: 'var(--correct-green)', m: 0 }}>
                {results.length > 0 ? (results.reduce((acc, r) => acc + r.score, 0) / results.length).toFixed(1) : '0'}
              </h3>
            </div>
          </div>

          <div className="flex-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <input 
              type="text" 
              placeholder="Search by name, college, or department..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ padding: '10px 15px', width: '100%', maxWidth: '400px', border: '1px solid var(--border-color)', borderRadius: '6px', backgroundColor: 'var(--bg-accent)', color: 'var(--text-main)', outline: 'none' }}
            />
            {filteredResults.length > 0 && (
              <button onClick={exportToCSV} className="btn" style={{ fontSize: '0.8rem', padding: '8px 16px', display: 'flex', alignItems: 'center' }}>
                EXPORT CSV
              </button>
            )}
          </div>

          {filteredResults.length === 0 ? (
            <p style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '40px' }}>No records found matching your criteria.</p>
          ) : (
            <div className="table-responsive-wrapper">
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '700px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(0,0,0,0.2)', color: 'var(--primary-blue)', fontFamily: 'Orbitron' }}>
                  <th style={{ padding: '15px 10px' }}>Rank</th>
                  <th style={{ padding: '15px 10px' }}>Participant Details</th>
                  <th style={{ padding: '15px 10px' }}>Department</th>
                  <th style={{ padding: '15px 10px' }}>Score</th>
                  <th style={{ padding: '15px 10px' }}>Reaction Time</th>
                  <th style={{ padding: '15px 10px' }}>Grade</th>
                  <th style={{ padding: '15px 10px' }}>Status</th>
                  <th style={{ padding: '15px 10px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredResults.map((result, index) => (
                  <tr key={result.id} style={{ borderBottom: '1px solid rgba(0,0,0,0.05)', backgroundColor: index === 0 && !searchTerm ? 'rgba(2, 132, 199, 0.05)' : 'transparent' }}>
                    <td style={{ padding: '15px 10px', fontWeight: 'bold', fontSize: '1.2rem', color: index === 0 && !searchTerm ? 'var(--primary-blue)' : 'var(--text-main)' }}>
                      #{index + 1}
                    </td>
                    <td style={{ padding: '15px 10px' }}>
                      <div style={{ fontWeight: 'bold', fontSize: '1.1rem' }}>{result.name}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{result.college}</div>
                    </td>
                    <td style={{ padding: '15px 10px', color: 'var(--text-secondary)' }}>{result.department}</td>
                    <td style={{ padding: '15px 10px', fontFamily: 'Orbitron', fontWeight: 'bold', color: 'var(--primary-blue)', fontSize: '1.2rem' }}>
                      {result.score} / {result.totalQuestions}
                    </td>
                    <td style={{ padding: '15px 10px', fontWeight: '500' }}>
                      {result.totalTime !== undefined ? `${result.totalTime}s` : 'N/A'}
                    </td>
                    <td style={{ padding: '15px 10px' }}>{calculateGrade(result.score, result.totalQuestions)}</td>
                    <td style={{ padding: '15px 10px' }}>
                      {result.cheated ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', color: 'var(--wrong-red)', fontSize: '0.8rem', background: 'rgba(239, 68, 68, 0.1)', padding: '4px 8px', borderRadius: '4px' }}>
                          <AlertTriangle size={14} style={{ marginRight: '4px' }} /> VIOLATION
                        </span>
                      ) : (
                        <span style={{ display: 'inline-flex', alignItems: 'center', color: 'var(--correct-green)', fontSize: '0.8rem', background: 'rgba(16, 185, 129, 0.1)', padding: '4px 8px', borderRadius: '4px' }}>
                          <CheckCircle2 size={14} style={{ marginRight: '4px' }} /> CLEAN
                        </span>
                      )}
                    </td>
                    <td style={{ padding: '15px 10px' }}>
                      <button onClick={() => handleKickParticipant(result.id)} style={{ background: 'none', border: 'none', color: 'var(--wrong-red)', cursor: 'pointer', padding: '5px' }} title="Remove Participant">
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'questions' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div className="flex-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '15px' }}>
            <p style={{ color: 'var(--text-secondary)', margin: 0 }}>Total Questions: {questions.length}</p>
            <button onClick={handleAddNewQuestion} className="btn" style={{ padding: '8px 16px', fontSize: '0.8rem', display: 'flex', alignItems: 'center' }}>
              <Plus size={16} style={{ marginRight: '5px' }} /> ADD NEW QUESTION
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            {questions.map((q, index) => (
              <div key={q.id} style={{ background: 'rgba(0,0,0,0.05)', padding: '20px', borderRadius: '8px', border: editingId === q.id ? '1px solid var(--primary-blue)' : '1px solid var(--border-color)' }}>
                {editingId === q.id ? (
                  // EDIT FORM
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                    <div>
                      <label style={{ color: 'var(--primary-blue)', fontSize: '0.8rem' }}>Question Text</label>
                      <textarea 
                        value={editForm.question} 
                        onChange={e => setEditForm({...editForm, question: e.target.value})}
                        style={{ width: '100%', padding: '10px', background: 'rgba(0,0,0,0.05)', color: 'var(--text-main)', border: '1px solid var(--border-color)', borderRadius: '4px', minHeight: '60px', marginTop: '5px' }}
                      />
                    </div>
                    
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                      {editForm.options.map((opt, oIndex) => (
                        <div key={oIndex}>
                          <label style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>Option {oIndex + 1}</label>
                          <input 
                            value={opt} 
                            onChange={e => {
                              const newOpts = [...editForm.options];
                              newOpts[oIndex] = e.target.value;
                              setEditForm({...editForm, options: newOpts});
                            }}
                            style={{ width: '100%', padding: '8px', background: 'rgba(0,0,0,0.05)', color: 'var(--text-main)', border: '1px solid rgba(0,0,0,0.1)', borderRadius: '4px', marginTop: '5px' }}
                          />
                        </div>
                      ))}
                    </div>

                    <div>
                      <label style={{ color: 'var(--correct-green)', fontSize: '0.8rem' }}>Correct Option Index (0 = Opt 1, 3 = Opt 4)</label>
                      <select 
                        value={editForm.correctAnswer} 
                        onChange={e => setEditForm({...editForm, correctAnswer: parseInt(e.target.value)})}
                        style={{ display: 'block', width: '100%', padding: '8px', background: 'var(--bg-accent)', color: 'var(--text-main)', border: '1px solid var(--correct-green)', borderRadius: '4px', marginTop: '5px' }}
                      >
                        <option value={0}>Option 1</option>
                        <option value={1}>Option 2</option>
                        <option value={2}>Option 3</option>
                        <option value={3}>Option 4</option>
                      </select>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                      <button onClick={handleCancelEdit} className="btn" style={{ borderColor: 'var(--text-secondary)', color: 'var(--text-secondary)', padding: '6px 12px' }}>
                        <X size={14} style={{ marginRight: '5px', display: 'inline' }} /> CANCEL
                      </button>
                      <button onClick={handleSaveEdit} className="btn" style={{ borderColor: 'var(--correct-green)', color: 'var(--correct-green)', padding: '6px 12px' }}>
                        <Save size={14} style={{ marginRight: '5px', display: 'inline' }} /> SAVE
                      </button>
                    </div>
                  </div>
                ) : (
                  // VIEW MODE
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <p style={{ fontWeight: '500', fontSize: '1.1rem', marginBottom: '15px' }}>
                        <span style={{ color: 'var(--primary-blue)', marginRight: '10px' }}>Q{index + 1}.</span> 
                        {q.question}
                      </p>
                      <div style={{ display: 'flex', gap: '5px' }}>
                        <button onClick={() => handleEditClick(q)} style={{ background: 'none', border: 'none', color: 'var(--primary-blue)', cursor: 'pointer', padding: '5px' }} title="Edit"><Edit2 size={16} /></button>
                        <button onClick={() => handleDeleteQuestion(q.id)} style={{ background: 'none', border: 'none', color: 'var(--wrong-red)', cursor: 'pointer', padding: '5px' }} title="Delete"><Trash2 size={16} /></button>
                      </div>
                    </div>
                    
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                      {q.options.map((opt, oIndex) => (
                        <div key={oIndex} style={{ 
                          padding: '8px 12px', 
                          background: 'rgba(0,0,0,0.02)', 
                          borderRadius: '4px',
                          borderLeft: q.correctAnswer === oIndex ? '3px solid var(--correct-green)' : '3px solid transparent'
                        }}>
                          {q.correctAnswer === oIndex && <CheckCircle2 size={14} color="var(--correct-green)" style={{ marginRight: '5px', display: 'inline', verticalAlign: 'text-bottom' }} />}
                          <span style={{ fontSize: '0.9rem', color: q.correctAnswer === oIndex ? 'var(--text-main)' : 'var(--text-secondary)' }}>{opt}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
}

export default Admin;
