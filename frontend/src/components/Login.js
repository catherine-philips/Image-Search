import React, { useState } from 'react';
import '../styles/Login.css';

const Login = ({ onLogin }) => {
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Handle form submit
// Login.js
const handleSubmit = (e) => {
  e.preventDefault();
  const name = email.split("@")[0]; // extract "hema" from email
  onLogin({ status: true, name });
};


  // Toggle between login/signup
  const toggleMode = () => {
    setIsLoginMode(!isLoginMode);
  };

  return (
    <div className="login-container">
      <div className="login-card">
        {/* Logo Centered */}
        <div className="login-logo">
          <img src="/search.png" alt="Logo" />
        </div>

        {/* <h1>Hello!</h1>/ */}
        <h2>{isLoginMode ? 'Login to Your Account' : 'Sign Up to Get Started'}</h2>

        {/* Form */}
        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <span className="input-icon"></span>
            <input
              type="email"
              placeholder="Email Address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="input-group">
            <span className="input-icon"></span>
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="login-button">
            {isLoginMode ? 'Login' : 'Sign Up'}
          </button>
        </form>

        {/* Forgot Password */}
        {/* <div className="forgot-password">
          <a href="#">Forgot Password?</a>
        </div> */}

        {/* Toggle between Login & Signup */}
        <div className="toggle-mode">
          {isLoginMode ? (
            <p>
              {/* Don&apos;t have an account?{' '} */}
              {/* <button type="button" onClick={toggleMode} className="link-button"> */}
                {/* Sign Up */}
              {/* </button> */}
            </p>
          ) : (
            <p>
              Already have an account?{' '}
              <button type="button" onClick={toggleMode} className="link-button">
                Login
              </button>
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default Login;
