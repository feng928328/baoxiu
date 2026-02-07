import React, { useState, useEffect } from 'react'
import { Card, Row, Col, Statistic, List, Tag, Button, Empty } from 'antd'
import { ToolOutlined, CheckCircleOutlined, ClockCircleOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'

const Dashboard = () => {
  const [stats, setStats] = useState({ pending: 0, processing: 0, completed: 0 })
  const [recentOrders, setRecentOrders] = useState([])
  const navigate = useNavigate()

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const response = await axios.get('/api/repair?limit=5')
      const orders = response.data.orders || []
      setRecentOrders(orders)

      const stats = {
        pending: orders.filter(o => o.status === 'pending').length,
        processing: orders.filter(o => o.status === 'processing').length,
        completed: orders.filter(o => o.status === 'completed').length
      }
      setStats(stats)
    } catch (error) {
      console.error('获取数据失败:', error)
    }
  }

  const getStatusTag = (status) => {
    const statusMap = {
      pending: { color: 'orange', text: '待处理' },
      processing: { color: 'blue', text: '处理中' },
      completed: { color: 'green', text: '已完成' },
      cancelled: { color: 'red', text: '已取消' }
    }
    const config = statusMap[status] || { color: 'default', text: status }
    return <Tag color={config.color}>{config.text}</Tag>
  }

  return (
    <div>
      <h1 style={{ marginBottom: '24px' }}>我的报修</h1>
      <Row gutter={16} style={{ marginBottom: '24px' }}>
        <Col span={8}>
          <Card>
            <Statistic
              title="待处理"
              value={stats.pending}
              prefix={<ClockCircleOutlined />}
              valueStyle={{ color: '#faad14' }}
            />
          </Card>
        </Col>
        <Col span={8}>
          <Card>
            <Statistic
              title="处理中"
              value={stats.processing}
              prefix={<ToolOutlined />}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col span={8}>
          <Card>
            <Statistic
              title="已完成"
              value={stats.completed}
              prefix={<CheckCircleOutlined />}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
      </Row>
      <Card
        title="最近报修"
        extra={
          <Button type="primary" onClick={() => navigate('/repairs/create')}>
            提交新报修
          </Button>
        }
      >
        {recentOrders.length === 0 ? (
          <Empty description="暂无报修记录" />
        ) : (
          <List
            itemLayout="horizontal"
            dataSource={recentOrders}
            renderItem={(item) => (
              <List.Item
                actions={[
                  <Button
                    type="link"
                    onClick={() => navigate(`/repairs/${item.id}`)}
                  >
                    查看详情
                  </Button>
                ]}
              >
                <List.Item.Meta
                  title={
                    <div>
                      {item.title} {getStatusTag(item.status)}
                    </div>
                  }
                  description={`${item.category} | ${item.location} | ${new Date(item.created_at).toLocaleString('zh-CN')}`}
                />
              </List.Item>
            )}
          />
        )}
      </Card>
    </div>
  )
}

export default Dashboard
