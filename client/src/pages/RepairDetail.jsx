import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  Card,
  Descriptions,
  Tag,
  Button,
  Image,
  Rate,
  Form,
  Input,
  Space,
  Divider,
  message
} from 'antd'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'

const { TextArea } = Input

const RepairDetail = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(false)
  const [reviewing, setReviewing] = useState(false)
  const [form] = Form.useForm()

  useEffect(() => {
    fetchOrder()
  }, [id])

  const fetchOrder = async () => {
    try {
      const response = await axios.get(`/api/repair/${id}`)
      setOrder(response.data.order)
      if (response.data.order.review_comment) {
        form.setFieldsValue({
          rating: response.data.order.rating,
          comment: response.data.order.review_comment
        })
      }
    } catch (error) {
      message.error('获取报修单详情失败')
      navigate('/repairs')
    }
  }

  const handleStatusChange = async (status) => {
    setLoading(true)
    try {
      await axios.patch(`/api/repair/${id}/status`, { status })
      message.success('状态更新成功')
      fetchOrder()
    } catch (error) {
      message.error(error.response?.data?.error || '更新失败')
    } finally {
      setLoading(false)
    }
  }

  const handleReview = async (values) => {
    setReviewing(true)
    try {
      await axios.post(`/api/repair/${id}/review`, values)
      message.success('评价成功')
      fetchOrder()
    } catch (error) {
      message.error(error.response?.data?.error || '评价失败')
    } finally {
      setReviewing(false)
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

  if (!order) {
    return <div>加载中...</div>
  }

  const canReview = user && order.user_id === user.id && order.status === 'completed' && !order.review_comment
  const canManage = user && (user.role === 'admin' || user.role === 'worker')

  return (
    <div>
      <Button onClick={() => navigate('/repairs')} style={{ marginBottom: '16px' }}>
        返回列表
      </Button>
      <Card title={order.title} extra={getStatusTag(order.status)}>
        <Descriptions column={2} bordered>
          <Descriptions.Item label="报修人">{order.user_name}</Descriptions.Item>
          <Descriptions.Item label="联系电话">{order.user_phone || '-'}</Descriptions.Item>
          <Descriptions.Item label="类别">{order.category}</Descriptions.Item>
          <Descriptions.Item label="位置">{order.location}</Descriptions.Item>
          <Descriptions.Item label="优先级">
            <Tag>{order.priority === 'urgent' ? '紧急' : order.priority === 'high' ? '高' : order.priority === 'low' ? '低' : '普通'}</Tag>
          </Descriptions.Item>
          <Descriptions.Item label="创建时间">
            {new Date(order.created_at).toLocaleString('zh-CN')}
          </Descriptions.Item>
          {order.worker_name && (
            <>
              <Descriptions.Item label="维修工">{order.worker_name}</Descriptions.Item>
              <Descriptions.Item label="维修工电话">{order.worker_phone || '-'}</Descriptions.Item>
            </>
          )}
          {order.completed_at && (
            <Descriptions.Item label="完成时间">
              {new Date(order.completed_at).toLocaleString('zh-CN')}
            </Descriptions.Item>
          )}
        </Descriptions>
        <Divider />
        <div style={{ marginBottom: '16px' }}>
          <h3>问题描述</h3>
          <p>{order.description}</p>
        </div>
        {order.image_url && (
          <div style={{ marginBottom: '16px' }}>
            <h3>问题图片</h3>
            <Image
              src={`${import.meta.env.VITE_API_URL || 'http://localhost:3001'}${order.image_url}`}
              alt="报修图片"
              style={{ maxWidth: '500px' }}
            />
          </div>
        )}
        {canManage && (
          <>
            <Divider />
            <Space>
              <Button
                onClick={() => handleStatusChange('processing')}
                disabled={order.status !== 'pending'}
                loading={loading}
              >
                开始处理
              </Button>
              <Button
                type="primary"
                onClick={() => handleStatusChange('completed')}
                disabled={order.status === 'completed' || order.status === 'cancelled'}
                loading={loading}
              >
                标记完成
              </Button>
              <Button
                danger
                onClick={() => handleStatusChange('cancelled')}
                disabled={order.status === 'completed' || order.status === 'cancelled'}
                loading={loading}
              >
                取消
              </Button>
            </Space>
          </>
        )}
        {order.review_comment && (
          <>
            <Divider />
            <div>
              <h3>评价</h3>
              <Rate disabled value={order.rating} />
              <p style={{ marginTop: '8px' }}>{order.review_comment}</p>
            </div>
          </>
        )}
        {canReview && (
          <>
            <Divider />
            <Form form={form} onFinish={handleReview} layout="vertical">
              <Form.Item
                name="rating"
                label="评分"
                rules={[{ required: true, message: '请选择评分' }]}
              >
                <Rate />
              </Form.Item>
              <Form.Item name="comment" label="评价内容">
                <TextArea rows={4} placeholder="请输入评价内容..." />
              </Form.Item>
              <Form.Item>
                <Button type="primary" htmlType="submit" loading={reviewing}>
                  提交评价
                </Button>
              </Form.Item>
            </Form>
          </>
        )}
      </Card>
    </div>
  )
}

export default RepairDetail
