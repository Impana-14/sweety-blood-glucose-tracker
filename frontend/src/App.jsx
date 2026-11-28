
import { useState } from 'react';
import Dashboard from './Dashboard';
import './App.css';

const API_BASE_URL = 'http://localhost:5000/api';

function App() {
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem('sweetyUser');
    return savedUser ? JSON.parse(savedUser) : null;
  });

  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage('');
    setLoading(true);

    try {
      const endpoint = isLogin
        ? '/auth/login'
        : '/auth/register';

      const requestBody = isLogin
        ? { email, password }
        : { name, email, password };

      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Something went wrong.');
      }

      if (isLogin) {
        if (!data.token) {
          throw new Error('Login succeeded but no authentication token was received.');
        }

        const loggedInUser = data.user || { email };

        localStorage.setItem('sweetyToken', data.token);
        localStorage.setItem('sweetyUser', JSON.stringify(loggedInUser));

        setUser(loggedInUser);
        setMessage('Login successful!');
      } else {
        setMessage('Registration successful! Please log in.');
        setIsLogin(true);
        setName('');
        setPassword('');
      }
    } catch (error) {
      setMessage(error.message);
    } finally {
        setLoading(false);
      }
    };

    const handleLogout = () => {
      localStorage.removeItem('sweetyToken');
      localStorage.removeItem('sweetyUser');
      setUser(null);
      setMessage('');
      setEmail('');
      setPassword('');
    };

    if (user) {
      return (
        <Dashboard
          user={user}
          onLogout={handleLogout}
        />
      );
    }

  return (
    <main className="auth-container">
      <section className="auth-card">
        <div className="brand auth-brand">
          <span className="brand-icon">♥</span>
          <span>Sweety</span>
        </div>

        <p className="eyebrow">YOUR HEALTH, YOUR WAY</p>

        <h1>
          {isLogin ? 'Welcome back!' : 'Create your account'}
        </h1>

        <p className="auth-description">
          {isLogin
            ? 'Sign in to keep track of your blood glucose readings.'
            : 'Join Sweety to start monitoring your blood glucose.'}
        </p>

        <form onSubmit={handleSubmit}>
          {!isLogin && (
            <div className="form-group">
              <label htmlFor="name">Full name</label>
              <input
                id="name"
                type="text"
                placeholder="Enter your full name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
              />
            </div>
          )}

          <div className="form-group">
            <label htmlFor="email">Email address</label>
            <input
              id="email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              minLength={8}
              required
            />
          </div>

          {message && (
            <p className="form-message" role="alert">
              {message}
            </p>
          )}

          <button
            className="submit-button"
            type="submit"
            disabled={loading}
          >
            {loading
              ? 'Please wait...'
              : isLogin
                ? 'Sign in'
                : 'Create account'}
          </button>
        </form>

        <p className="toggle-auth">
          {isLogin
            ? "Don't have an account?"
            : 'Already have an account?'}
          {' '}
          <button
            type="button"
            onClick={() => {
              setIsLogin(!isLogin);
              setMessage('');
            }}
          >
            {isLogin ? 'Register' : 'Sign in'}
          </button>
        </p>
      </section>
    </main>
  );
}

export default App;
