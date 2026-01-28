import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'

const API_BASE_URL = 'http://localhost:3000/api/v1'

function Dashboard({ user, onLogout }) {
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingTask, setEditingTask] = useState(null)
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    status: 'PENDING'
  })
  const navigate = useNavigate()

  const getAuthHeaders = () => {
    const token = localStorage.getItem('token')
    return { Authorization: `Bearer ${token}` }
  }

  const fetchTasks = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/tasks`, {
        headers: getAuthHeaders()
      })
      
      if (response.data.success) {
        setTasks(response.data.data.tasks)
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch tasks')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchTasks()
  }, [])

  const handleLogout = () => {
    onLogout()
    navigate('/login')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    try {
      if (editingTask) {
        const response = await axios.put(
          `${API_BASE_URL}/tasks/${editingTask.id}`,
          formData,
          { headers: getAuthHeaders() }
        )
        if (response.data.success) {
          setTasks(tasks.map(task => 
            task.id === editingTask.id ? response.data.data.task : task
          ))
        }
      } else {
        const response = await axios.post(
          `${API_BASE_URL}/tasks`,
          formData,
          { headers: getAuthHeaders() }
        )
        if (response.data.success) {
          setTasks([response.data.data.task, ...tasks])
        }
      }
      
      setShowForm(false)
      setEditingTask(null)
      setFormData({ title: '', description: '', status: 'PENDING' })
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save task')
    }
  }

  const handleEdit = (task) => {
    setEditingTask(task)
    setFormData({
      title: task.title,
      description: task.description || '',
      status: task.status
    })
    setShowForm(true)
  }

  const handleDelete = async (taskId) => {
    if (!window.confirm('Are you sure you want to delete this task?')) {
      return
    }

    try {
      const response = await axios.delete(
        `${API_BASE_URL}/tasks/${taskId}`,
        { headers: getAuthHeaders() }
      )
      
      if (response.data.success) {
        setTasks(tasks.filter(task => task.id !== taskId))
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete task')
    }
  }

  const resetForm = () => {
    setShowForm(false)
    setEditingTask(null)
    setFormData({ title: '', description: '', status: 'PENDING' })
  }

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '50px' }}>Loading tasks...</div>
  }

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
        <div>
          <h2>Dashboard</h2>
          <p>Welcome, {user.email} ({user.role})</p>
        </div>
        <div>
          <button 
            onClick={() => setShowForm(true)}
            style={{ 
              marginRight: '10px', 
              padding: '8px 16px',
              backgroundColor: '#007bff',
              color: 'white',
              border: 'none',
              cursor: 'pointer'
            }}
          >
            Add Task
          </button>
          <button 
            onClick={handleLogout}
            style={{ 
              padding: '8px 16px',
              backgroundColor: '#dc3545',
              color: 'white',
              border: 'none',
              cursor: 'pointer'
            }}
          >
            Logout
          </button>
        </div>
      </div>

      {error && (
        <div style={{ 
          color: 'red', 
          marginBottom: '20px', 
          padding: '10px',
          border: '1px solid #f5c6cb',
          backgroundColor: '#f8d7da'
        }}>
          {error}
        </div>
      )}

      {showForm && (
        <div style={{ 
          marginBottom: '30px', 
          padding: '20px',
          border: '1px solid #ddd',
          borderRadius: '5px'
        }}>
          <h3>{editingTask ? 'Edit Task' : 'Add New Task'}</h3>
          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: '15px' }}>
              <label>Title:</label>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={(e) => setFormData({...formData, title: e.target.value})}
                required
                style={{ width: '100%', padding: '8px', marginTop: '5px' }}
              />
            </div>
            <div style={{ marginBottom: '15px' }}>
              <label>Description:</label>
              <textarea
                name="description"
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                style={{ width: '100%', padding: '8px', marginTop: '5px', minHeight: '80px' }}
              />
            </div>
            <div style={{ marginBottom: '15px' }}>
              <label>Status:</label>
              <select
                name="status"
                value={formData.status}
                onChange={(e) => setFormData({...formData, status: e.target.value})}
                style={{ width: '100%', padding: '8px', marginTop: '5px' }}
              >
                <option value="PENDING">Pending</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="COMPLETED">Completed</option>
              </select>
            </div>
            <div>
              <button 
                type="submit"
                style={{ 
                  marginRight: '10px',
                  padding: '8px 16px',
                  backgroundColor: '#28a745',
                  color: 'white',
                  border: 'none',
                  cursor: 'pointer'
                }}
              >
                {editingTask ? 'Update' : 'Create'}
              </button>
              <button 
                type="button"
                onClick={resetForm}
                style={{ 
                  padding: '8px 16px',
                  backgroundColor: '#6c757d',
                  color: 'white',
                  border: 'none',
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div>
        <h3>Tasks ({tasks.length})</h3>
        {tasks.length === 0 ? (
          <p>No tasks found. Create your first task!</p>
        ) : (
          <div>
            {tasks.map(task => (
              <div 
                key={task.id} 
                style={{ 
                  marginBottom: '15px',
                  padding: '15px',
                  border: '1px solid #ddd',
                  borderRadius: '5px',
                  backgroundColor: '#f9f9f9'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                  <div style={{ flex: 1 }}>
                    <h4 style={{ margin: '0 0 5px 0' }}>{task.title}</h4>
                    {task.description && (
                      <p style={{ margin: '0 0 10px 0', color: '#666' }}>{task.description}</p>
                    )}
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                      <span style={{ 
                        padding: '2px 8px',
                        borderRadius: '3px',
                        fontSize: '12px',
                        backgroundColor: 
                          task.status === 'COMPLETED' ? '#d4edda' :
                          task.status === 'IN_PROGRESS' ? '#fff3cd' : '#f8d7da',
                        color: 
                          task.status === 'COMPLETED' ? '#155724' :
                          task.status === 'IN_PROGRESS' ? '#856404' : '#721c24'
                      }}>
                        {task.status.replace('_', ' ')}
                      </span>
                      <span style={{ fontSize: '12px', color: '#666' }}>
                        Owner: {task.owner.email}
                      </span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '5px' }}>
                    <button 
                      onClick={() => handleEdit(task)}
                      style={{ 
                        padding: '5px 10px',
                        backgroundColor: '#ffc107',
                        color: 'black',
                        border: 'none',
                        cursor: 'pointer',
                        fontSize: '12px'
                      }}
                    >
                      Edit
                    </button>
                    <button 
                      onClick={() => handleDelete(task.id)}
                      style={{ 
                        padding: '5px 10px',
                        backgroundColor: '#dc3545',
                        color: 'white',
                        border: 'none',
                        cursor: 'pointer',
                        fontSize: '12px'
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default Dashboard
