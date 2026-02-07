import React, { useState, useEffect } from 'react'
import { Card, List, Tag, Select, Button, Empty, Pagination } from 'antd'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'

const RepairList = () => {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(false)
  const [filters, setFilters] = useState({ status: '', category: '' })
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0 })
  const navigate = useNavigate()

  useEffect(() => {
    fetchOrders()
  }, [filters, pagination.page])

  const fetchOrders = async () => {
    setLoading(true)
    try {
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        ...filters
      }
      const response = await axios.get('/api/repair', { params })
      setOrders(response.data.orders || [])
      setPagination({ ...pagination, total: response.data.total || 0 })
    } catch (error) {
      console.error('获取报修列表失败:', error)
    } finally {
      setLoading(false)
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
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
        <h1>报修列表</h1>
        <Button type="primary" onClick={() => navigate('/repairs/create')}>
          提交新报修
        </Button>
      </div>
      <Card>
        <div style={{ marginBottom: '16px', display: 'flex', gap: '16px' }}>
          <Select
            placeholder="筛选状态"
            style={{ width: 150 }}
            allowClear
            value={filters.status || undefined}
            onChange={(value) => setFilters({ ...filters, status: value || '' })}
          >
            <Select.Option value="pending">待处理</Select.Option>
            <Select.Option value="processing">处理中</Select.Option>
            <Select.Option value="completed">已完成</Select.Option>
            <Select.Option value="cancelled">已取消</Select.Option>
          </Select>
          <Select
            placeholder="筛选类别"
            style={{ width: 150 }}
            allowClear
            value={filters.category || undefined}
            onChange={(value) => setFilters({ ...filters, category: value || '' })}
          >
            <Select.Option value="水电">水电</Select.Option>
            <Select.Option value="网络">网络</Select.Option>
            <Select.Option value="空调">空调</Select.Option>
            <Select.Option value="门窗">门窗</Select.Option>
            <Select.Option value="其他">其他</Select.Option>
          </Select>
        </div>
        {orders.length === 0 ? (
          <Empty description="暂无报修记录" />
        ) : (
          <>
            <List
              loading={loading}
              itemLayout="horizontal"
              dataSource={orders}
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
            <div style={{ marginTop: '16px', textAlign: 'right' }}>
              <Pagination
                current={pagination.page}
                pageSize={pagination.limit}
                total={pagination.total}
                onChange={(page) => setPagination({ ...pagination, page })}
              />
            </div>
          </>
        )}
      </Card>
    </div>
  )
}

export default RepairList
