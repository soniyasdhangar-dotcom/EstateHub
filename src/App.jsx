import './App.css'
import Dashboard from './Dashboard'
import { useState, useEffect } from 'react'
import { supabase } from './supabase'

function App() {
  const [userRole, setUserRole] = useState('')
  const [showLogin, setShowLogin] = useState(false)
  const [authMode, setAuthMode] = useState('login')

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [selectedRole, setSelectedRole] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)

  const [location, setLocation] = useState('')
  const [type, setType] = useState('')
  const [maxBudget, setMaxBudget] = useState('')
  const [properties, setProperties] = useState([])
  const [propertiesLoading, setPropertiesLoading] = useState(true)
  const [selectedProperty, setSelectedProperty] = useState(null)

  useEffect(() => {
    let mounted = true

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (mounted) {
        setUserRole(session?.user?.user_metadata?.role || '')
        setLoading(false)
      }
    })

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((event, session) => {

      if (event === 'PASSWORD_RECOVERY') {
        setAuthMode('updatePassword')
        setShowLogin(true)
        setUserRole('')
        setMessage('Enter your new password below.')
      } else if (event === 'SIGNED_OUT') {
        setUserRole('')
      } else if (event === 'SIGNED_IN') {
        setUserRole(session?.user?.user_metadata?.role || '')
      }
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    async function fetchProperties() {
      const { data, error } = await supabase
        .from('properties')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) {
        console.error('Could not load properties:', error.message)
      } else {
        setProperties(data || [])
      }

      setPropertiesLoading(false)
    }

    fetchProperties()
  }, [])

  const filteredProperties = properties.filter(property => {
    const matchesLocation = (property.location || '')
      .toLowerCase()
      .includes(location.toLowerCase())

    const matchesType = type === '' || property.type === type

    const price = Number(
      String(property.price || '').replace(/[₹,\s]/g, '')
    )

    const matchesBudget =
      maxBudget === '' || (price > 0 && price <= Number(maxBudget))

    return matchesLocation && matchesType && matchesBudget
  })

  async function handleSubmit(e) {
    e.preventDefault()
    setMessage('')

    if (authMode === 'register') {
      if (!selectedRole) {
        setMessage('Please select your account type.')
        return
      }

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
            role: selectedRole
          }
        }
      })

      if (error) {
        setMessage(error.message)
        return
      }

      if (data.session) {
        setMessage('Account created successfully!')
        setShowLogin(false)
      } else {
        setMessage(
          'Registration successful! Please check your email to confirm your account, then log in.'
        )
        setAuthMode('login')
      }

    } else {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      })

      if (error) {
        setMessage(error.message)
        return
      }

      const role = data.user.user_metadata?.role

      if (!role) {
        setMessage(
          'Your account has no assigned role. Please contact the administrator.'
        )
        await supabase.auth.signOut()
        return
      }

      setUserRole(role)
      setShowLogin(false)
    }

    setPassword('')
    setShowPassword(false)
  }

  async function handleForgotPassword(e) {
    e.preventDefault()
    setMessage('')

    const { error } = await supabase.auth.resetPasswordForEmail(
      email.trim(),
      {
        redirectTo: window.location.origin
      }
    )

    if (error) {
      setMessage(error.message)
      return
    }

    setMessage(
      'Password reset link sent! Please check your email.'
    )
  }

  async function handleUpdatePassword(e) {
    e.preventDefault()
    setMessage('')

    const { error } = await supabase.auth.updateUser({
      password
    })

    if (error) {
      setMessage(error.message)
      return
    }

    await supabase.auth.signOut()

    setPassword('')
    setShowPassword(false)
    setAuthMode('login')
    setMessage('Password updated successfully. Please log in with your new password.')
  }

  async function handleLogout() {
    const { error } = await supabase.auth.signOut()

    if (error) {
      setMessage(error.message)
      return
    }

    setUserRole('')
  }

  function changeAuthMode(mode) {
    setAuthMode(mode)
    setMessage('')
    setPassword('')
    setShowPassword(false)
    setSelectedRole('')
  }

  if (loading) {
    return <p>Loading EstateHub...</p>
  }

  if (userRole) {
    return (
      <Dashboard
        role={userRole}
        onBack={handleLogout}
      />
    )
  }

  if (selectedProperty) {
    return (
      <div className="website">
        <nav className="navbar">
          <h2>Estate<span>Hub.</span></h2>

          <button
            className="login-btn"
            onClick={() => setSelectedProperty(null)}
          >
            Back to Properties
          </button>
        </nav>

        <section style={{
          maxWidth: '1000px',
          margin: '50px auto',
          padding: '25px',
          color: '#18352b'
        }}>
          {selectedProperty.image && (
            <img
              src={selectedProperty.image}
              alt={selectedProperty.name}
              style={{
                width: '100%',
                maxHeight: '450px',
                objectFit: 'cover',
                borderRadius: '12px'
              }}
            />
          )}

          <h1>{selectedProperty.name}</h1>
          <h2>{selectedProperty.price}</h2>
          <p>📍 {selectedProperty.location}</p>
          <p>Property Type: {selectedProperty.type}</p>

          <h3>About This Property</h3>
          <p>{selectedProperty.description}</p>

          <button
            className="login-btn"
            onClick={() => {
              setSelectedProperty(null)
              setAuthMode('login')
              setShowLogin(true)
              setMessage('')
            }}
          >
            Login to Continue
          </button>
        </section>
      </div>
    )
  }

  return (
    <div className="website">

      <nav className="navbar">
        <h2>Estate<span>Hub.</span></h2>

        <div className="nav-links">
          <a href="#">Home</a>
          <a href="#properties">Properties</a>
          <a href="#about">About</a>
          <a href="#contact">Contact</a>
        </div>

        <button
          className="login-btn"
          onClick={() => {
            changeAuthMode('login')
            setShowLogin(true)
          }}
        >
          Login / Register
        </button>
      </nav>

      <section className="hero">
        <div className="hero-content">
          <p className="tagline">FIND YOUR PERFECT PLACE</p>

          <h1>
            Discover a Place<br />
            You'll Love to <span>Call Home.</span>
          </h1>

          <p className="description">
            Explore beautiful properties and find a home that matches
            your lifestyle, dreams and budget.
          </p>

          <div className="search-box">
            <input
              placeholder="Enter location..."
              value={location}
              onChange={e => setLocation(e.target.value)}
            />

            <input
              type="number"
              placeholder="Maximum budget (₹)"
              value={maxBudget}
              onChange={e => setMaxBudget(e.target.value)}
            />

            <select
              value={type}
              onChange={e => setType(e.target.value)}
            >
              <option value="">All property types</option>
              <option>Apartment</option>
              <option>House</option>
              <option>Villa</option>
              <option>Plot</option>
              <option>Commercial</option>
            </select>

            <button
              onClick={() =>
                document.getElementById('properties').scrollIntoView({
                  behavior: 'smooth'
                })
              }
            >
              Search Properties
            </button>
          </div>
        </div>
      </section>

      <section className="properties" id="properties">
        <p className="tagline">EXPLORE OUR COLLECTION</p>
        <h2>Featured Properties</h2>
        <p>Find a property that feels like home.</p>

        <div className="property-grid">
          {propertiesLoading ? (
            <p>Loading properties...</p>
          ) : filteredProperties.length > 0 ? (
            filteredProperties.map(property => (
              <div className="property-card" key={property.id}>
                {property.image && (
                  <img
                    src={property.image}
                    alt={property.name}
                  />
                )}

                <div className="card-info">
                  <h3>{property.name}</h3>
                  <p>{property.location}</p>
                  <p>{property.type}</p>
                  <h3>{property.price}</h3>
                  <p>{property.description}</p>

                  <button
                    onClick={() => setSelectedProperty(property)}
                  >
                    View Details
                  </button>
                </div>
              </div>
            ))
          ) : (
            <p>No properties found. Try another search.</p>
          )}
        </div>
      </section>

      <section className="about" id="about">
        <h2>Your Property Journey Starts Here</h2>
        <p>
          We bring buyers, sellers and property agents together in one place.
        </p>
      </section>

      <footer id="contact">
        <h2>EstateHub.</h2>
        <p>Your trusted real estate management platform.</p>
        <p>© 2026 EstateHub. All rights reserved.</p>
      </footer>

      {showLogin && (
        <div className="modal-overlay">
          <div className="login-modal">

            <button
              className="close-btn"
              onClick={() => {
                setShowLogin(false)
                setMessage('')
              }}
            >
              ×
            </button>

            <h2>
              {authMode === 'register'
                ? 'Create Account'
                : authMode === 'forgot'
                  ? 'Forgot Password'
                  : authMode === 'updatePassword'
                    ? 'Create New Password'
                    : 'Welcome Back'}
            </h2>

            <p>
              {authMode === 'register'
                ? 'Join EstateHub today.'
                : authMode === 'forgot'
                  ? 'Enter your registered email address.'
                  : authMode === 'updatePassword'
                    ? 'Enter your new password below.'
                    : 'Login to your EstateHub account.'}
            </p>

            {authMode === 'forgot' ? (

              <form onSubmit={handleForgotPassword}>
                <input
                  type="email"
                  placeholder="Email Address"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                />

                {message && <p>{message}</p>}

                <button className="submit-btn" type="submit">
                  Send Reset Link
                </button>

                <p className="switch-text">
                  <button
                    type="button"
                    onClick={() => changeAuthMode('login')}
                  >
                    Back to Login
                  </button>
                </p>
              </form>

            ) : authMode === 'updatePassword' ? (

              <form onSubmit={handleUpdatePassword}>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="New Password (at least 6 characters)"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    minLength={6}
                    required
                    style={{ paddingRight: '65px' }}
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{
                      position: 'absolute',
                      right: '10px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      border: 'none',
                      background: 'transparent',
                      cursor: 'pointer'
                    }}
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>

                {message && <p>{message}</p>}

                <button className="submit-btn" type="submit">
                  Update Password
                </button>
              </form>

            ) : (

              <form onSubmit={handleSubmit}>
                {authMode === 'register' && (
                  <input
                    placeholder="Full Name"
                    value={fullName}
                    onChange={e => setFullName(e.target.value)}
                    required
                  />
                )}

                <input
                  type="email"
                  placeholder="Email Address"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                />

                <div style={{ position: 'relative' }}>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Password (at least 6 characters)"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    minLength={6}
                    required
                    style={{ paddingRight: '65px' }}
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{
                      position: 'absolute',
                      right: '10px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      border: 'none',
                      background: 'transparent',
                      cursor: 'pointer'
                    }}
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>

                {authMode === 'register' && (
                  <select
                    value={selectedRole}
                    onChange={e => setSelectedRole(e.target.value)}
                    required
                  >
                    <option value="">Select Account Type</option>
                    <option value="Buyer">Buyer</option>
                    <option value="Seller">Seller</option>
                    <option value="Broker">Broker</option>
                  </select>
                )}

                {authMode === 'login' && (
                  <p className="switch-text">
                    <button
                      type="button"
                      onClick={() => changeAuthMode('forgot')}
                    >
                      Forgot Password?
                    </button>
                  </p>
                )}

                {message && <p>{message}</p>}

                <button className="submit-btn" type="submit">
                  {authMode === 'register' ? 'Register' : 'Login'}
                </button>

                <p className="switch-text">
                  {authMode === 'register'
                    ? 'Already have an account?'
                    : "Don't have an account?"}

                  <button
                    type="button"
                    onClick={() =>
                      changeAuthMode(
                        authMode === 'register' ? 'login' : 'register'
                      )
                    }
                  >
                    {authMode === 'register' ? 'Login' : 'Register'}
                  </button>
                </p>
              </form>
            )}

          </div>
        </div>
      )}

    </div>
  )
}

export default App