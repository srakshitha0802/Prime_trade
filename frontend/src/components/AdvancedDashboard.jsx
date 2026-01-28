import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { taskAPI, notificationAPI } from '../utils/api'
import socketService from '../utils/socket'

function AdvancedDashboard({ user, onLogout }) {
  const [tasks, setTasks] = useState([])
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showNotifications, setShowNotifications] = useState(false)
  const [showTaskForm, setShowTaskForm] = useState(false)
  const [editingTask, setEditingTask] = useState(null)
  const [filters, setFilters] = useState({
    status: '',
    priority: '',
    category: '',
    search: '',
    sortBy: 'createdAt',
    sortOrder: 'desc',
  })
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 0 })
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    status: 'PENDING',
    priority: 'MEDIUM',
    category: 'GENERAL',
    dueDate: '',
    tags: '',
  })
  const navigate = useNavigate()

  useEffect(() => {
    const token = localStorage.getItem('accessToken')
    if (token) {
      socketService.connect(token)
      socketService.joinNotifications()
      
      socketService.onNewNotification((notification) => {
        setNotifications(prev => [notification, ...prev.slice(0, 9)])
        setUnreadCount(prev => prev + 1)
      })

      socketService.onUnreadCount((count) => {
        setUnreadCount(count)
      })

      socketService.onTaskUpdate(({ task, action }) => {
        if (action === 'deleted') {
          setTasks(prev => prev.filter(t => t.id !== task.id))
        } else {
          setTasks(prev => {
            const index = prev.findIndex(t => t.id === task.id)
            if (index >= 0) {
              const newTasks = [...prev]
              newTasks[index] = task
              return newTasks
            } else {
              return [task, ...prev]
            }
          })
        }
      })
    }

    return () => {
      socketService.disconnect()
    }
  }, [])

  useEffect(() => {
    fetchTasks()
    fetchNotifications()
  }, [filters, pagination.page])

  const fetchTasks = async () => {
    try {
      const params = { ...filters, page: pagination.page, limit: pagination.limit }
      const response = await taskAPI.getTasks(params)
      
      if (response.data.success) {
        setTasks(response.data.data.tasks)
        setPagination(response.data.data.pagination)
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch tasks')
    } finally {
      setLoading(false)
    }
  }

  const fetchNotifications = async () => {
    try {
      const response = await notificationAPI.getNotifications({ limit: 10 })
      
      if (response.data.success) {
        setNotifications(response.data.data.notifications)
        setUnreadCount(response.data.data.unreadCount)
      }
    } catch (err) {
      console.error('Failed to fetch notifications:', err)
    }
  }

  const handleLogout = () => {
    const refreshToken = localStorage.getItem('refreshToken')
    if (refreshToken) {
      taskAPI.logout(refreshToken).catch(console.error)
    }
    socketService.disconnect()
    onLogout()
    navigate('/login')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    try {
      if (editingTask) {
        const response = await taskAPI.updateTask(editingTask.id, formData)
        if (response.data.success) {
          setTasks(tasks.map(task => 
            task.id === editingTask.id ? response.data.data.task : task
          ))
        }
      } else {
        const response = await taskAPI.createTask(formData)
        if (response.data.success) {
          setTasks([response.data.data.task, ...tasks])
        }
      }
      
      setShowTaskForm(false)
      setEditingTask(null)
      resetForm()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save task')
    }
  }

  const handleEdit = (task) => {
    setEditingTask(task)
    setFormData({
      title: task.title,
      description: task.description || '',
      status: task.status,
      priority: task.priority,
      category: task.category,
      dueDate: task.dueDate ? new Date(task.dueDate).toISOString().slice(0, 16) : '',
      tags: task.tags || '',
    })
    setShowTaskForm(true)
  }

  const handleDelete = async (taskId) => {
    if (!window.confirm('Are you sure you want to delete this task?')) {
      return
    }

    try {
      await taskAPI.deleteTask(taskId)
      setTasks(tasks.filter(task => task.id !== taskId))
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete task')
    }
  }

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }))
    setPagination(prev => ({ ...prev, page: 1 }))
  }

  const resetForm = () => {
    setShowTaskForm(false)
    setEditingTask(null)
    setFormData({
      title: '',
      description: '',
      status: 'PENDING',
      priority: 'MEDIUM',
      category: 'GENERAL',
      dueDate: '',
      tags: '',
    })
  }

  const markAllNotificationsAsRead = async () => {
    try {
      await notificationAPI.markAllAsRead()
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })))
      setUnreadCount(0)
      socketService.markAllNotificationsRead()
    } catch (err) {
      console.error('Failed to mark notifications as read:', err)
    }
  }

  const getPriorityColor = (priority) => {
    const colors = {
      LOW: '#28a745',
      MEDIUM: '#ffc107',
      HIGH: '#fd7e14',
      URGENT: '#dc3545',
    }
    return colors[priority] || '#6c757d'
  }

  const getStatusColor = (status) => {
    const colors = {
      PENDING: '#6c757d',
      IN_PROGRESS: '#007bff',
      COMPLETED: '#28a745',
    }
    return colors[status] || '#6c757d'
  }

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '50px' }}>Loading...</div>
  }

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
        <div>
          <h2>Advanced Dashboard</h2>
          <p>Welcome, {user.email} ({user.role})</p>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <button 
              onClick={() => setShowNotifications(!showNotifications)}
              style={{ 
                padding: '8px 16px',
                backgroundColor: '#007bff',
                color: 'white',
                border: 'none',
                cursor: 'pointer',
                borderRadius: '4px'
              }}
            >
              Notifications {unreadCount > 0 && (
                <span style={{ 
                  backgroundColor: '#dc3545', 
                  borderRadius: '50%', 
                  padding: '2px 6px',
                  marginLeft: '5px',
                  fontSize: '12px'
                }}>
                  {unreadCount}
                </span>
              )}
            </button>
            
            {showNotifications && (
              <div style={{
                position: 'absolute',
                right: 0,
                top: '100%',
                width: '300px',
                backgroundColor: 'white',
                border: '1px solid #ddd',
                borderRadius: '4px',
                boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
                zIndex: 1000,
                maxHeight: '400px',
                overflowY: 'auto'
              }}>
                <div style={{ padding: '10px', borderBottom: '1px solid #ddd', display: 'flex', justifyContent: 'space-between' }}>
                  <strong>Notifications</strong>
                  <button 
                    onClick={markAllNotificationsAsRead}
                    style={{ 
                      background: 'none', 
                      border: 'none', 
                      color: '#007bff', 
                      cursor: 'pointer',
                      fontSize: '12px'
                    }}
                  >
                    Mark all read
                  </button>
                </div>
                {notifications.length === 0 ? (
                  <div style={{ padding: '20px', textAlign: 'center' }}>No notifications</div>
                ) : (
                  notifications.map(notification => (
                    <div 
                      key={notification.id}
                      style={{ 
                        padding: '10px',
                        borderBottom: '1px solid #eee',
                        backgroundColor: notification.isRead ? 'white' : '#f8f9fa'
                      }}
                    >
                      <div style={{ fontWeight: notification.isRead ? 'normal' : 'bold' }}>
                        {notification.title}
                      </div>
                      <div style={{ fontSize: '12px', color: '#666' }}>
                        {notification.message}
                      </div>
                      <div style={{ fontSize: '10px', color: '#999', marginTop: '5px' }}>
                        {new Date(notification.createdAt).toLocaleString()}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
          
          <button 
            onClick={() => setShowTaskForm(true)}
            style={{ 
              padding: '8px 16px',
              backgroundColor: '#28a745',
              color: 'white',
              border: 'none',
              cursor: 'pointer',
              borderRadius: '4px'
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
              cursor: 'pointer',
              borderRadius: '4px'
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

      {/* Filters */}
      <div style={{ 
        marginBottom: '20px', 
        padding: '15px',
        backgroundColor: '#f8f9fa',
        borderRadius: '4px'
      }}>
        <h3>Filters</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px' }}>
          <input
            type="text"
            placeholder="Search tasks..."
            value={filters.search}
            onChange={(e) => handleFilterChange('search', e.target.value)}
            style={{ padding: '8px' }}
          />
          
          <select
            value={filters.status}
            onChange={(e) => handleFilterChange('status', e.target.value)}
            style={{ padding: '8px' }}
          >
            <option value="">All Status</option>
            <option value="PENDING">Pending</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="COMPLETED">Completed</option>
          </select>
          
          <select
            value={filters.priority}
            onChange={(e) => handleFilterChange('priority', e.target.value)}
            style={{ padding: '8px' }}
          >
            <option value="">All Priority</option>
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
            <option value="URGENT">Urgent</option>
          </select>
          
          <input
            type="text"
            placeholder="Category"
            value={filters.category}
            onChange={(e) => handleFilterChange('category', e.target.value)}
            style={{ padding: '8px' }}
          />
          
          <select
            value={filters.sortBy}
            onChange={(e) => handleFilterChange('sortBy', e.target.value)}
            style={{ padding: '8px' }}
          >
            <option value="createdAt">Created Date</option>
            <option value="updatedAt">Updated Date</option>
            <option value="dueDate">Due Date</option>
            <option value="priority">Priority</option>
          </select>
          
          <select
            value={filters.sortOrder}
            onChange={(e) => handleFilterChange('sortOrder', e.target.value)}
            style={{ padding: '8px' }}
          >
            <option value="desc">Descending</option>
            <option value="asc">Ascending</option>
          </select>
        </div>
      </div>

      {/* Task Form */}
      {showTaskForm && (
        <div style={{ 
          marginBottom: '30px', 
          padding: '20px',
          border: '1px solid #ddd',
          borderRadius: '5px',
          backgroundColor: 'white'
        }}>
          <h3>{editingTask ? 'Edit Task' : 'Add New Task'}</h3>
          <form onSubmit={handleSubmit}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '15px' }}>
              <div>
                <label>Title:</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({...formData, title: e.target.value})}
                  required
                  style={{ width: '100%', padding: '8px', marginTop: '5px' }}
                />
              </div>
              
              <div>
                <label>Priority:</label>
                <select
                  value={formData.priority}
                  onChange={(e) => setFormData({...formData, priority: e.target.value})}
                  style={{ width: '100%', padding: '8px', marginTop: '5px' }}
                >
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                  <option value="URGENT">Urgent</option>
                </select>
              </div>
              
              <div>
                <label>Status:</label>
                <select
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
                <label>Category:</label>
                <input
                  type="text"
                  value={formData.category}
                  onChange={(e) => setFormData({...formData, category: e.target.value})}
                  style={{ width: '100%', padding: '8px', marginTop: '5px' }}
                />
              </div>
              
              <div>
                <label>Due Date:</label>
                <input
                  type="datetime-local"
                  value={formData.dueDate}
                  onChange={(e) => setFormData({...formData, dueDate: e.target.value})}
                  style={{ width: '100%', padding: '8px', marginTop: '5px' }}
                />
              </div>
              
              <div>
                <label>Tags:</label>
                <input
                  type="text"
                  value={formData.tags}
                  onChange={(e) => setFormData({...formData, tags: e.target.value})}
                  placeholder="comma separated"
                  style={{ width: '100%', padding: '8px', marginTop: '5px' }}
                />
              </div>
            </div>
            
            <div style={{ marginTop: '15px' }}>
              <label>Description:</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                style={{ width: '100%', padding: '8px', marginTop: '5px', minHeight: '80px' }}
              />
            </div>
            
            <div style={{ marginTop: '15px' }}>
              <button 
                type="submit"
                style={{ 
                  marginRight: '10px',
                  padding: '8px 16px',
                  backgroundColor: '#28a745',
                  color: 'white',
                  border: 'none',
                  cursor: 'pointer',
                  borderRadius: '4px'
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
                  cursor: 'pointer',
                  borderRadius: '4px'
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tasks List */}
      <div>
        <h3>Tasks ({pagination.total})</h3>
        {tasks.length === 0 ? (
          <p>No tasks found. Create your first task!</p>
        ) : (
          <>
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
                      
                      <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                        <span style={{ 
                          padding: '2px 8px',
                          borderRadius: '3px',
                          fontSize: '12px',
                          backgroundColor: getStatusColor(task.status),
                          color: 'white'
                        }}>
                          {task.status.replace('_', ' ')}
                        </span>
                        
                        <span style={{ 
                          padding: '2px 8px',
                          borderRadius: '3px',
                          fontSize: '12px',
                          backgroundColor: getPriorityColor(task.priority),
                          color: 'white'
                        }}>
                          {task.priority}
                        </span>
                        
                        <span style={{ 
                          padding: '2px 8px',
                          borderRadius: '3px',
                          fontSize: '12px',
                          backgroundColor: '#e9ecef',
                          color: '#495057'
                        }}>
                          {task.category}
                        </span>
                        
                        {task.dueDate && (
                          <span style={{ fontSize: '12px', color: '#666' }}>
                            Due: {new Date(task.dueDate).toLocaleDateString()}
                          </span>
                        )}
                        
                        {task.tags && (
                          <span style={{ fontSize: '12px', color: '#666' }}>
                            Tags: {task.tags}
                          </span>
                        )}
                        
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
                          fontSize: '12px',
                          borderRadius: '4px'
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
                          fontSize: '12px',
                          borderRadius: '4px'
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            
            {/* Pagination */}
            {pagination.pages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', marginTop: '20px' }}>
                <button 
                  onClick={() => setPagination(prev => ({ ...prev, page: Math.max(1, prev.page - 1) }))}
                  disabled={pagination.page === 1}
                  style={{ 
                    padding: '8px 16px',
                    backgroundColor: pagination.page === 1 ? '#ccc' : '#007bff',
                    color: 'white',
                    border: 'none',
                    cursor: pagination.page === 1 ? 'not-allowed' : 'pointer',
                    borderRadius: '4px'
                  }}
                >
                  Previous
                </button>
                
                <span style={{ padding: '8px 16px' }}>
                  Page {pagination.page} of {pagination.pages}
                </span>
                
                <button 
                  onClick={() => setPagination(prev => ({ ...prev, page: Math.min(pagination.pages, prev.page + 1) }))}
                  disabled={pagination.page === pagination.pages}
                  style={{ 
                    padding: '8px 16px',
                    backgroundColor: pagination.page === pagination.pages ? '#ccc' : '#007bff',
                    color: 'white',
                    border: 'none',
                    cursor: pagination.page === pagination.pages ? 'not-allowed' : 'pointer',
                    borderRadius: '4px'
                  }}
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

export default AdvancedDashboard
