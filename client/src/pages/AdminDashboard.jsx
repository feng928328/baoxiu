import React, { useState, useEffect } from 'react'
import { Card, Row, Col, Statistic, Table, Tag, Button, Modal, Form, Input, Select, message } from 'antd'
import { UserOutlined, ToolOutlined, StarOutlined } from '@ant-design/icons'
import axios from 'axios'

const AdminDashboard = () => {
  const [stats, setStats] = useState({})
  const [users, setUsers] = useState([])
  const [workers, setWorkers] = useState([])
  const [loading, setLoading] = useState(false)
  const [userModalVisible, setUserModalVisible] = useState(false)
  const [form] = Form.useForm()

  useEffect(() => {
    fetchStats()
    fetchUsers()
    fetchWorkers()
  }, [])

  const fetchStats = async () => {
    try {
      const response = await axios.get('/api/admin/stats')
      setStats(response.data.stats)
    } catch (error) {
      console.error('获取统计失败:', error)
    }
  }

  const fetchUsers = async () => {
    setLoading(true)
    try {
      const response = await axios.get('/api/admin/users?limit=100')
      setUsers(response.data.users || [])
    } catch (error) {
      console.error('获取用户列表失败:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchWorkers = async () => {
    try {
      const response = await axios.get('/api/admin/workers')
      setWorkers(response.data.workers || [])
    } catch (error) {
      console.error('获取维修工列表失败:', error)
    }
  }

  const handleCreateUser = async (values) => {
    try {
      await axios.post('/api/admin/users', values)
      message.success('用户创建成功')
      setUserModalVisible(false)
      form.resetFields()
      fetchUsers()
    } catch (error) {
      message.error(error.response?.data?.error || '创建失败')
    }
  }

  const handleDeleteUser = async (id) => {
    try {
      await axios.delete(`/api/admin/users/${id}`)
      message.success('用户删除成功')
      fetchUsers()
    } catch (error) {
      message.error(error.response?.data?.error || '删除失败')
    }
  }

  const userColumns = [
    {
      title: '用户名',
      dataIndex: 'username',
      key: 'username'
    },
    {
      title: '姓名',
      dataIndex: 'name',
      key: 'name'
    },
    {
      title: '角色',
      dataIndex: 'role',
      key: 'role',
      render: (role) => {
        const roleMap = {
          admin: { color: 'red', text: '管理员' },
          worker: { color: 'blue', text: '维修工' },
          teacher: { color: 'green', text: '教职工' },
          student: { color: 'default', text: '学生' }
        }
        const config = roleMap[role] || { color: 'default', text: role }
        return <Tag color={config.color}>{config.text}</Tag>
      }
    },
    {
      title: '电话',
      dataIndex: 'phone',
      key: 'phone'
    },
    {
      title: '邮箱',
      dataIndex: 'email',
      key: 'email'
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Button danger size="small" onClick={() => handleDeleteUser(record.id)}>
          删除
        </Button>
      )
    }
  ]

  return (
    <div>
      <h1 style={{ marginBottom: '24px' }}>管理后台</h1>
      <Row gutter={16} style={{ marginBottom: '24px' }}>
        <Col span={6}>
          <Card>
            <Statistic
              title="总报修单"
              value={stats.total || 0}
              prefix={<ToolOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="平均评分"
              value={stats.avgRating ? stats.avgRating.toFixed(1) : 0}
              prefix={<StarOutlined />}
              valueStyle={{ color: '#faad14' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="总用户数"
              value={users.length}
              prefix={<UserOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="维修工数"
              value={workers.length}
              prefix={<UserOutlined />}
            />
          </Card>
        </Col>
      </Row>
      <Card
        title="用户管理"
        extra={
          <Button type="primary" onClick={() => setUserModalVisible(true)}>
            创建用户
          </Button>
        }
      >
        <Table
          columns={userColumns}
          dataSource={users}
          loading={loading}
          rowKey="id"
          pagination={{ pageSize: 10 }}
        />
      </Card>
      <Modal
        title="创建用户"
        open={userModalVisible}
        onCancel={() => {
          setUserModalVisible(false)
          form.resetFields()
        }}
        footer={null}
      >
        <Form form={form} onFinish={handleCreateUser} layout="vertical">
          <Form.Item name="username" label="用户名" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="password" label="密码" rules={[{ required: true }]}>
            <Input.Password />
          </Form.Item>
          <Form.Item name="name" label="姓名" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="role" label="角色" rules={[{ required: true }]}>
            <Select>
              <Select.Option value="student">学生</Select.Option>
              <Select.Option value="teacher">教职工</Select.Option>
              <Select.Option value="worker">维修工</Select.Option>
              <Select.Option value="admin">管理员</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item name="phone" label="电话">
            <Input />
          </Form.Item>
          <Form.Item name="email" label="邮箱">
            <Input />
          </Form.Item>
          <Form.Item name="department" label="部门/院系">
            <Input />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block>
              创建
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default AdminDashboard
