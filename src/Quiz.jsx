import React, { useState, useEffect, useRef } from 'react';
import { Play, Zap, AlertTriangle, RotateCcw, CheckCircle2, XCircle, LogIn, Lock } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { questions as defaultQuestions } from './data';
import { db } from './firebase';
import { collection, addDoc, doc, getDoc } from 'firebase/firestore';
import './index.css';

function Quiz() {
  const navigate = useNavigate();
  const [questions, setQuestions] = useState(defaultQuestions);
  const [gameState, setGameState] = useState('register'); // register, start, playing, result
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(10);
  const [totalTimeTaken, setTotalTimeTaken] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [isCheating, setIsCheating] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  
  const [participant, setParticipant] = useState({
    id: Date.now().toString(),
    name: '',
    college: '',
    department: ''
  });
  
  const timerRef = useRef(null);
  const questionDuration = 10;

  useEffect(() => {
    const fetchQuestions = async () => {
      try {
        const docSnap = await getDoc(doc(db, "system", "questions"));
        if (docSnap.exists() && docSnap.data().questions) {
          setQuestions(docSnap.data().questions);
        }
      } catch (e) {
        console.error("Firebase fetch error, proceeding with local questions.", e);
      }
    };
    fetchQuestions();
  }, []);

  useEffect(() => {
    // Only apply anticheat during 'playing'
    if (gameState !== 'playing') return;

    const handleContextMenu = (e) => e.preventDefault();
    const handleCopy = (e) => e.preventDefault();
    const handleVisibilityChange = () => {
      if (document.hidden) {
        setIsCheating(true);
        endGame();
      }
    };
    const handleKeyDown = (e) => {
      if (
        (e.metaKey && e.shiftKey && (e.key === 's' || e.key === 'S' || e.key === '3' || e.key === '4')) ||
        (e.ctrlKey && e.shiftKey && (e.key === 's' || e.key === 'S')) ||
        e.key === 'PrintScreen'
      ) {
        e.preventDefault();
        navigator.clipboard.writeText('');
        setIsCheating(true);
        endGame();
      }
    };
    const handleKeyUp = (e) => {
      if (e.key === 'PrintScreen') {
        e.preventDefault();
        navigator.clipboard.writeText('');
        setIsCheating(true);
        endGame();
      }
    };

    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('copy', handleCopy);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('copy', handleCopy);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.addEventListener('keydown', handleKeyDown);
      window.addEventListener('keyup', handleKeyUp);
    };
  }, [gameState]);

  useEffect(() => {
    if (gameState === 'playing' && !isCheating) {
      if (timeLeft > 0) {
        timerRef.current = setTimeout(() => setTimeLeft((prev) => prev - 1), 1000);
      } else {
        handleNextQuestion();
      }
    }
    return () => clearTimeout(timerRef.current);
  }, [timeLeft, gameState, isCheating]);

  useEffect(() => {
    const saveResults = async () => {
      if (gameState === 'result') {
        try {
          await addDoc(collection(db, "quizResults"), {
            name: participant.name || 'Anonymous',
            college: participant.college || 'N/A',
            department: participant.department || 'N/A',
            score: score,
            totalQuestions: questions.length,
            totalTime: totalTimeTaken,
            date: new Date().toISOString(),
            cheated: isCheating
          });
        } catch (err) {
          console.error("Error saving result to database!", err);
          alert("Warning: Could not connect to database to save score. Please notify admin.");
        }
      }
    };
    saveResults();
  }, [gameState, score, isCheating]);

  const handleRegister = (e) => {
    e.preventDefault();
    if (!participant.name) return;
    setGameState('start');
  };

  const startGame = () => {
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      setGameState('playing');
      setCurrentQuestionIndex(0);
      setScore(0);
      setTimeLeft(questionDuration);
      setTotalTimeTaken(0);
      setAnswers([]);
      setIsCheating(false);
    }, 1500);
  };

  const handleOptionSelect = (index) => setSelectedOption(index);

  const handleNextQuestion = () => {
    const currentQ = questions[currentQuestionIndex];
    const timeSpent = questionDuration - timeLeft;
    
    // Add 10 seconds if they skipped entirely, otherwise actual time spent
    setTotalTimeTaken(prev => prev + timeSpent);

    if (selectedOption === currentQ.correctAnswer) {
      setScore((prev) => prev + 1);
    }
    setAnswers((prev) => [...prev, { questionId: currentQ.id, selected: selectedOption, correct: currentQ.correctAnswer }]);

    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex((prev) => prev + 1);
      setSelectedOption(null);
      setTimeLeft(questionDuration);
    } else {
      endGame();
    }
  };

  const endGame = async () => {
    setGameState('result');
    clearTimeout(timerRef.current);
  };

  const getPerformanceMessage = () => {
    const percentage = (score / questions.length) * 100;
    if (percentage >= 80) return "Excellent! You are a power grid master.";
    if (percentage >= 60) return "Good job! Solid understanding of energy systems.";
    if (percentage >= 40) return "Not bad, but room for improvement.";
    return "Needs Improvement. Review the basics of electrical engineering.";
  };

  const getPerformanceColor = () => {
    const percentage = (score / questions.length) * 100;
    if (percentage >= 80) return "var(--correct-green)";
    if (percentage >= 60) return "var(--primary-blue)";
    if (percentage >= 40) return "var(--primary-blue)";
    return "var(--wrong-red)";
  };

  const dashArray = 176;
  const dashOffset = dashArray - (dashArray * timeLeft) / questionDuration;

  return (
    <>
      
      
      {isCheating && (
        <div className="warning-overlay">
          <AlertTriangle size={64} style={{ marginBottom: '20px' }} />
          <h2 style={{ fontSize: '2rem', marginBottom: '10px' }}>WARNING: Security Violation</h2>
          <p>Tab switching or a screenshot attempt was detected. Your quiz has been auto-submitted.</p>
          <button className="btn" style={{ marginTop: '30px', borderColor: 'white', color: 'var(--text-main)' }} onClick={() => setGameState('result')}>
            View Results
          </button>
        </div>
      )}

      {isLoading ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', zIndex: 10 }}>
          <div className="loader"></div>
          <p style={{ marginTop: '20px', color: 'var(--primary-blue)', fontWeight: 'bold' }}>INITIALIZING SYSTEMS...</p>
        </div>
      ) : (
        <AnimatePresence mode="wait">
          {gameState === 'register' && (
            <motion.div 
              key="register"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="glass-panel"
              style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', width: '100vw', padding: '3rem', textAlign: 'center', zIndex: 10, borderRadius: 0, borderTop: 'none', borderBottom: 'none' }}
            >
              <div style={{ maxWidth: '600px', width: '100%' }}>
                <Zap size={48} color="var(--primary-blue)" style={{ margin: '0 auto 10px' }} />
                <h1 style={{ fontSize: '2.2rem', marginBottom: '5px', textTransform: 'uppercase', color: 'var(--primary-blue)' }}>
                  ElectraQuest 2026 ⚡
                </h1>
                <p style={{ color: 'var(--primary-blue)', marginBottom: '20px', fontSize: '0.9rem', fontWeight: '500' }}>An IEEE-Inspired Quiz by IEEE IAS SB CE Kidangoor</p>
                <h2 style={{ fontSize: '1.4rem', marginBottom: '20px', color: 'var(--text-main)', borderTop: '1px solid rgba(0,0,0,0.1)', paddingTop: '20px' }}>PARTICIPANT REGISTRATION</h2>
                
                <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: '15px', textAlign: 'left' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '5px', color: 'var(--primary-blue)', fontSize: '0.9rem' }}>Full Name *</label>
                  <input 
                    type="text" 
                    required 
                    value={participant.name} 
                    onChange={e => setParticipant({...participant, name: e.target.value})}
                    style={{ width: '100%', padding: '12px', background: 'rgba(0,0,0,0.03)', border: '1px solid var(--border-color)', borderRadius: '6px', color: 'var(--text-main)', outline: 'none' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '5px', color: 'var(--primary-blue)', fontSize: '0.9rem' }}>College/University</label>
                  <input 
                    type="text" 
                    value={participant.college} 
                    onChange={e => setParticipant({...participant, college: e.target.value})}
                    style={{ width: '100%', padding: '12px', background: 'rgba(0,0,0,0.03)', border: '1px solid var(--border-color)', borderRadius: '6px', color: 'var(--text-main)', outline: 'none' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '5px', color: 'var(--primary-blue)', fontSize: '0.9rem' }}>Department/Major</label>
                  <input 
                    type="text" 
                    value={participant.department} 
                    onChange={e => setParticipant({...participant, department: e.target.value})}
                    style={{ width: '100%', padding: '12px', background: 'rgba(0,0,0,0.03)', border: '1px solid var(--border-color)', borderRadius: '6px', color: 'var(--text-main)', outline: 'none' }}
                  />
                </div>
                <button type="submit" className="btn" style={{ marginTop: '10px' }}>PROCEED</button>
              </form>
              <div style={{ marginTop: '30px', borderTop: '1px solid rgba(0,0,0,0.1)', paddingTop: '20px' }}>
                <button onClick={() => navigate('/admin')} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center', margin: '0 auto', fontSize: '0.9rem' }}>
                  <Lock size={14} style={{ marginRight: '5px' }} /> Admin Access
                </button>
              </div>
              </div>
            </motion.div>
          )}

          {gameState === 'start' && (
            <motion.div 
              key="start"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="glass-panel"
              style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', width: '100vw', padding: '3rem', textAlign: 'center', zIndex: 10, borderRadius: 0, borderTop: 'none', borderBottom: 'none' }}
            >
             <div style={{ maxWidth: '600px', width: '100%' }}>
              <Zap size={48} color="var(--primary-blue)" style={{ margin: '0 auto 10px' }} />
              <h1 style={{ fontSize: '2.5rem', marginBottom: '5px', textTransform: 'uppercase', color: 'var(--primary-blue)' }}>
                ElectraQuest 2026 ⚡
              </h1>
              <p style={{ color: 'var(--primary-blue)', marginBottom: '30px', fontSize: '1rem', fontWeight: '500' }}>An IEEE-Inspired Quiz by IEEE IAS SB CE Kidangoor</p>
              <p style={{ color: 'var(--primary-blue)', marginBottom: '5px', fontSize: '1.2rem', fontWeight: 'bold' }}>Welcome, {participant.name}</p>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '30px', fontSize: '1rem' }}>
                {participant.college && `${participant.college} - `}{participant.department}
              </p>
              
              <div style={{ textAlign: 'left', background: 'rgba(0,0,0,0.05)', padding: '20px', borderRadius: '8px', marginBottom: '30px' }}>
                <h3 style={{ color: 'var(--primary-blue)', marginBottom: '15px' }}>RULES OF ENGAGEMENT:</h3>
                <ul style={{ listStyleType: 'none', padding: 0 }}>
                  <li style={{ marginBottom: '10px', display: 'flex', alignItems: 'center' }}><div style={{ width: '8px', height: '8px', background: 'var(--primary-blue)', borderRadius: '50%', marginRight: '10px' }}></div> {questions.length} Multiple Choice Questions</li>
                  <li style={{ marginBottom: '10px', display: 'flex', alignItems: 'center' }}><div style={{ width: '8px', height: '8px', background: 'var(--primary-blue)', borderRadius: '50%', marginRight: '10px' }}></div> 10 seconds per question strictly enforced</li>
                  <li style={{ marginBottom: '10px', display: 'flex', alignItems: 'center' }}><div style={{ width: '8px', height: '8px', background: 'var(--primary-blue)', borderRadius: '50%', marginRight: '10px' }}></div> Cannot return to previous questions</li>
                  <li style={{ display: 'flex', alignItems: 'center' }}><div style={{ width: '8px', height: '8px', background: 'var(--wrong-red)', borderRadius: '50%', marginRight: '10px' }}></div> Tab switching & screenshots trigger auto-submit</li>
                </ul>
              </div>

              <button className="btn" onClick={startGame} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto', fontSize: '1.2rem', padding: '15px 40px' }}>
                <Play size={20} style={{ marginRight: '10px' }} /> START DIAGNOSTIC
              </button>
             </div>
            </motion.div>
          )}

          {gameState === 'playing' && !isCheating && (
            <motion.div 
              key="playing"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05 }}
              className="glass-panel"
              style={{ width: '90%', maxWidth: '800px', display: 'flex', flexDirection: 'column', zIndex: 10 }}
            >
              <div className="flex-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '15px 20px', borderBottom: '1px solid var(--border-color)' }}>
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  <Zap size={24} color="var(--primary-blue)" style={{ marginRight: '10px' }} />
                  <span style={{ color: 'var(--text-secondary)', fontWeight: '500' }}>QUESTION {currentQuestionIndex + 1} / {questions.length}</span>
                </div>
                
                <div className={`timer-container ${timeLeft <= 3 ? 'timer-warning' : ''}`}>
                  <svg className="timer-svg" viewBox="0 0 60 60">
                    <circle className="timer-circle-bg" cx="30" cy="30" r="28" />
                    <circle className="timer-circle-prog" cx="30" cy="30" r="28" style={{ strokeDashoffset: dashOffset }} />
                  </svg>
                  <div className="timer-text">{timeLeft}</div>
                </div>
              </div>

              <div style={{ padding: '20px' }}>
                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentQuestionIndex}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.3 }}
                  >
                    <h2 style={{ fontSize: '1.5rem', lineHeight: '1.4', marginBottom: '30px', minHeight: '80px' }}>
                      {questions[currentQuestionIndex].question}
                    </h2>
                    
                    <div>
                      {questions[currentQuestionIndex].options.map((option, idx) => (
                        <button 
                          key={idx}
                          className={`option-btn ${selectedOption === idx ? 'selected' : ''}`}
                          onClick={() => handleOptionSelect(idx)}
                        >
                          <span className="option-letter">{String.fromCharCode(65 + idx)}</span>
                          {option}
                        </button>
                      ))}
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>

              <div style={{ padding: '15px 20px', borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.02)' }}>
                <button 
                  className="btn" 
                  onClick={handleNextQuestion}
                  disabled={selectedOption === null}
                  style={{ opacity: selectedOption === null ? 0.5 : 1, pointerEvents: selectedOption === null ? 'none' : 'auto' }}
                >
                  {currentQuestionIndex === questions.length - 1 ? 'SUBMIT' : 'NEXT'}
                </button>
              </div>
            </motion.div>
          )}

          {gameState === 'result' && !isCheating && (
             <motion.div 
             key="result"
             initial={{ opacity: 0 }}
             animate={{ opacity: 1 }}
             className="glass-panel"
             style={{ padding: '3rem', maxWidth: '800px', width: '90%', textAlign: 'center', maxHeight: '90vh', overflowY: 'auto', zIndex: 10 }}
           >
             <h2 style={{ fontSize: '2rem', marginBottom: '20px', color: 'var(--text-main)' }}>DIAGNOSTIC COMPLETE</h2>
             
             <div style={{ 
               width: '150px', height: '150px', 
               borderRadius: '50%', 
               border: `4px solid ${getPerformanceColor()}`,
               display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center',
               margin: '0 auto 20px',
               boxShadow: `0 0 30px ${getPerformanceColor()}40`
             }}>
               <span style={{ fontSize: '3rem', fontWeight: 'bold', color: getPerformanceColor() }}>{score}</span>
               <span style={{ color: 'var(--text-secondary)' }}>/ {questions.length}</span>
             </div>

             <h3 style={{ color: getPerformanceColor(), marginBottom: '30px', fontSize: '1.2rem' }}>
               {getPerformanceMessage()}
             </h3>

             <div style={{ textAlign: 'left', borderTop: '1px solid rgba(0,0,0,0.1)', paddingTop: '30px' }}>
               <h3 style={{ marginBottom: '20px', color: 'var(--primary-blue)' }}>DETAILED ANALYSIS</h3>
               
               <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                 {answers.map((answer, i) => {
                   const q = questions[i];
                   const skipped = answer.selected === null;
                   const isCorrect = answer.selected === answer.correct;
                   
                   return (
                     <div key={i} style={{ 
                       background: 'rgba(0,0,0,0.05)', 
                       padding: '20px', 
                       borderRadius: '8px',
                       borderLeft: `4px solid ${skipped ? 'var(--text-secondary)' : isCorrect ? 'var(--correct-green)' : 'var(--wrong-red)'}`
                     }}>
                       <p style={{ marginBottom: '10px', fontWeight: '500' }}>{i+1}. {q.question}</p>
                       <div style={{ fontSize: '0.9rem' }}>
                         <div style={{ display: 'flex', alignItems: 'center', color: skipped ? 'var(--text-secondary)' : isCorrect ? 'var(--correct-green)' : 'var(--wrong-red)', marginBottom: '5px' }}>
                           {skipped ? <AlertTriangle size={16} style={{marginRight:'8px'}}/> : isCorrect ? <CheckCircle2 size={16} style={{marginRight:'8px'}}/> : <XCircle size={16} style={{marginRight:'8px'}}/>}
                           Your Answer: {skipped ? 'Time expired' : q.options[answer.selected]}
                         </div>
                         {(!isCorrect || skipped) && (
                           <div style={{ display: 'flex', alignItems: 'center', color: 'var(--correct-green)' }}>
                             <CheckCircle2 size={16} style={{marginRight:'8px'}}/>
                             Correct Answer: {q.options[q.correctAnswer]}
                           </div>
                         )}
                       </div>
                     </div>
                   );
                 })}
               </div>
               
               <div style={{ marginTop: '30px', padding: '15px', border: '1px dashed rgba(0,0,0,0.2)', borderRadius: '8px', color: 'var(--text-secondary)', fontSize: '0.9rem', textAlign: 'center' }}>
                 <p>If you encounter any technical error or have doubts regarding the diagnostics, please contact:</p>
                 <p style={{ fontWeight: 'bold', color: 'var(--primary-blue)', marginTop: '5px', fontSize: '1rem' }}>Adwaith Krishna S | No: 7025900705</p>
               </div>
             </div>
           </motion.div>
          )}
        </AnimatePresence>
      )}
    </>
  );
}

export default Quiz;
