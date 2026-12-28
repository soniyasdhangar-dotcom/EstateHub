
import { useState, useEffect } from 'react'
import { supabase } from './supabase'

function Dashboard({ role = 'Buyer', onBack }) {
  const [properties, setProperties] = useState([])
  const [name, setName] = useState('')
  const [price, setPrice] = useState('')
  const [location, setLocation] = useState('')
  const [description, setDescription] = useState('')
  const [type, setType] = useState('Apartment')
  const [imageFile, setImageFile] = useState(null)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  const fetchProperties = async () => {
    setLoading(true)

    const { data, error } = await supabase
      .from('properties')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) setMessage(error.message)
    else setProperties(data || [])

    setLoading(false)
  }

  useEffect(() => {
    fetchProperties()
  }, [])

  const addProperty = async (e) => {
    e.preventDefault()
    setSaving(true)
    setMessage('')

    let imageUrl = ''

    if (imageFile) {
      const safeName = imageFile.name.replace(/[^a-zA-Z0-9.-]/g, '-')
      const filePath = `${Date.now()}-${safeName}`

      const { error: uploadError } = await supabase.storage
        .from('property-images')
        .upload(filePath, imageFile)

      if (uploadError) {
        setMessage('Image upload failed: ' + uploadError.message)
        setSaving(false)
        return
      }

      const { data } = supabase.storage
        .from('property-images')
        .getPublicUrl(filePath)

      imageUrl = data.publicUrl
    }

    const { error } = await supabase
      .from('properties')
      .insert([{
        name,
        price,
        location,
        description,
        type,
        image: imageUrl
      }])

    if (error) {
      setMessage(error.message)
    } else {
      setMessage('Property and image added successfully!')
      setName('')
      setPrice('')
      setLocation('')
      setDescription('')
      setType('Apartment')
      setImageFile(null)

      const fileInput = document.getElementById('property-image')
      if (fileInput) fileInput.value = ''

      await fetchProperties()
    }

    setSaving(false)
  }

  const deleteProperty = async (id) => {
    const { error } = await supabase
      .from('properties')
      .delete()
      .eq('id', id)

    if (error) setMessage(error.message)
    else {
      setMessage('Property deleted.')
      await fetchProperties()
    }
  }

  const filteredProperties = properties.filter(property =>
    (property.location || '')
      .toLowerCase()
      .includes(search.toLowerCase())
  )

  const propertyCard = (property, showDelete = false) => (
    <div key={property.id} style={{
      background: 'white',
      padding: '20px',
      margin: '15px 0',
      borderRadius: '10px'
    }}>
      {property.image && (
        <img
          src={property.image}
          alt={property.name}
          style={{
            width: '100%',
            maxWidth: '350px',
            height: '200px',
            objectFit: 'cover',
            borderRadius: '8px'
          }}
        />
      )}

      <h3>{property.name}</h3>
      <p>{property.type}</p>
      <p>📍 {property.location}</p>
      <h3>{property.price}</h3>
      <p>{property.description}</p>

      {showDelete && (
        <button onClick={() => deleteProperty(property.id)}>
          Delete Listing
        </button>
      )}
    </div>
  )

  return (
    <div style={{
      padding: '40px',
      fontFamily: 'Arial',
      minHeight: '100vh',
      background: '#f4f6f4',
      color: '#18352b'
    }}>
      <button onClick={onBack}>← Back to Home</button>

      <h1>{role} Dashboard</h1>
      <p>Welcome to your EstateHub account.</p>

      {message && <p>{message}</p>}

      {loading ? <p>Loading properties...</p> : (
        <>
          {role === 'Seller' && (
            <section>
              <h2>Add a New Property</h2>

              <form onSubmit={addProperty} style={{
                display: 'grid',
                gap: '12px',
                maxWidth: '450px'
              }}>
                <input
                  placeholder="Property Name"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  required
                />

                <select
                  value={type}
                  onChange={e => setType(e.target.value)}
                >
                  <option>Apartment</option>
                  <option>House</option>
                  <option>Villa</option>
                  <option>Plot</option>
                  <option>Commercial</option>
                </select>

                <input
                  placeholder="Property Price (e.g. 5000000)"
                  value={price}
                  onChange={e => setPrice(e.target.value)}
                  required
                />

                <input
                  placeholder="Property Location"
                  value={location}
                  onChange={e => setLocation(e.target.value)}
                  required
                />

                <textarea
                  placeholder="Property Description"
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  required
                />

                <label htmlFor="property-image">
                  Choose Property Image
                </label>

                <input
                  id="property-image"
                  type="file"
                  accept="image/*"
                  onChange={e => setImageFile(e.target.files?.[0] || null)}
                />

                {imageFile && (
                  <p>Selected: {imageFile.name}</p>
                )}

                <button type="submit" disabled={saving}>
                  {saving ? 'Uploading and Saving...' : 'Add Property'}
                </button>
              </form>

              <h2>Your Property Listings ({properties.length})</h2>

              {properties.map(property => propertyCard(property, true))}
            </section>
          )}

          {role === 'Buyer' && (
            <section>
              <h2>Explore Available Properties</h2>

              <input
                placeholder="Search by location..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />

              {filteredProperties.length > 0
                ? filteredProperties.map(property => propertyCard(property))
                : <p>No properties found.</p>}
            </section>
          )}

          {role === 'Broker' && (
            <section>
              <h2>Broker Management Overview</h2>
              <h3>Total Properties: {properties.length}</h3>
              <h3>Available Listings: {properties.length}</h3>

              <h2>All Property Listings</h2>

              {properties.length > 0
                ? properties.map(property => propertyCard(property))
                : <p>No properties have been listed yet.</p>}

              <h2>Management Sections</h2>
              <p>Buyer Management: Coming soon</p>
              <p>Seller Management: Coming soon</p>
            </section>
          )}
        </>
      )}
    </div>
  )
}

export default Dashboard
