import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog'
import {
  Send,
  Copy,
  FileText,
  Trash2,
  Upload,
  ChevronDown,
  ThumbsUp,
  ThumbsDown,
  Loader2,
  Plus,
  CheckCircle,
  AlertCircle,
  File
} from 'lucide-react'
import { callAIAgent } from '@/utils/aiAgent'

// Agent configuration
const AGENT_ID = '695e181c52ab53b7bf377c46'
const KNOWLEDGE_BASE_ID = '695e1816299cd9b5444f1ae6'

// Types
interface ChatMessage {
  id: string
  type: 'user' | 'assistant'
  content: string
  sources?: SourceRef[]
  timestamp: Date
}

interface SourceRef {
  documentName: string
  pageNumber: number
  excerpt: string
  expanded?: boolean
}

interface Document {
  id: string
  name: string
  pageCount?: number
  uploadDate: Date
  status: 'processing' | 'ready'
}

// Chat Message Component
function ChatMessageComponent({ message, onCopy }: { message: ChatMessage; onCopy: () => void }) {
  const [sources, setSources] = useState<SourceRef[]>(message.sources || [])

  const toggleSource = (index: number) => {
    const newSources = [...sources]
    newSources[index].expanded = !newSources[index].expanded
    setSources(newSources)
  }

  return (
    <div className={`flex mb-4 ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-2xl px-4 py-3 rounded-lg ${
          message.type === 'user'
            ? 'bg-blue-500 text-white rounded-br-none'
            : 'bg-[#111827] text-white border border-gray-700 rounded-bl-none'
        }`}
      >
        <p className="text-sm md:text-base break-words">{message.content}</p>

        {message.type === 'assistant' && (
          <div className="mt-3 flex items-center gap-2">
            <button
              onClick={onCopy}
              className="p-1.5 hover:bg-gray-700 rounded transition-colors"
              title="Copy response"
            >
              <Copy size={16} className="text-gray-400" />
            </button>
            <button
              className="p-1.5 hover:bg-gray-700 rounded transition-colors"
              title="Helpful"
            >
              <ThumbsUp size={16} className="text-gray-400" />
            </button>
            <button
              className="p-1.5 hover:bg-gray-700 rounded transition-colors"
              title="Not helpful"
            >
              <ThumbsDown size={16} className="text-gray-400" />
            </button>
          </div>
        )}
      </div>

      {sources.length > 0 && message.type === 'assistant' && (
        <div className="mt-2 w-full">
          {sources.map((source, idx) => (
            <div key={idx} className="mt-2">
              <button
                onClick={() => toggleSource(idx)}
                className="flex items-center gap-2 text-gray-400 hover:text-gray-200 text-xs transition-colors"
              >
                <FileText size={14} />
                <span>{source.documentName}</span>
                <span className="text-gray-600">p. {source.pageNumber}</span>
                <ChevronDown
                  size={14}
                  className={`transition-transform ${source.expanded ? 'rotate-180' : ''}`}
                />
              </button>
              {source.expanded && (
                <div className="mt-2 ml-4 p-3 bg-[#111827] border border-gray-700 rounded text-xs text-gray-300">
                  {source.excerpt}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// Source Card Component
function SourceCard({ source, onDelete }: { source: Document; onDelete: (id: string) => void }) {
  const [confirmDelete, setConfirmDelete] = useState(false)

  return (
    <Card className="bg-[#111827] border-gray-700 hover:border-gray-600 transition-colors group">
      <CardContent className="pt-6">
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-3 flex-1">
            <File className="text-blue-500 mt-1 flex-shrink-0" size={20} />
            <div className="flex-1 min-w-0">
              <p className="font-medium text-white truncate">{source.name}</p>
              {source.pageCount && (
                <p className="text-xs text-gray-400 mt-1">{source.pageCount} pages</p>
              )}
              <p className="text-xs text-gray-500 mt-1">
                {source.uploadDate.toLocaleDateString()}
              </p>
              <Badge
                className="mt-2 text-xs"
                variant={source.status === 'ready' ? 'default' : 'secondary'}
              >
                {source.status === 'processing' ? (
                  <>
                    <Loader2 size={12} className="mr-1 animate-spin" />
                    Processing
                  </>
                ) : (
                  <>
                    <CheckCircle size={12} className="mr-1" />
                    Ready
                  </>
                )}
              </Badge>
            </div>
          </div>

          <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
            <AlertDialogTrigger asChild>
              <button className="p-2 hover:bg-red-500 hover:bg-opacity-20 rounded opacity-0 group-hover:opacity-100 transition-all">
                <Trash2 size={16} className="text-red-400" />
              </button>
            </AlertDialogTrigger>
            <AlertDialogContent className="bg-[#0a0a0f] border-gray-700">
              <AlertDialogTitle className="text-white">Delete Document</AlertDialogTitle>
              <AlertDialogDescription className="text-gray-400">
                Are you sure you want to delete "{source.name}"? This action cannot be undone.
              </AlertDialogDescription>
              <div className="flex gap-3 justify-end mt-4">
                <AlertDialogCancel className="bg-[#111827] hover:bg-[#1a1a2e] text-white border-gray-700">
                  Cancel
                </AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => onDelete(source.id)}
                  className="bg-red-500 hover:bg-red-600 text-white"
                >
                  Delete
                </AlertDialogAction>
              </div>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </CardContent>
    </Card>
  )
}

// File Upload Zone Component
function FileUploadZone({ onFilesSelected, isLoading }: { onFilesSelected: (files: File[]) => void; isLoading: boolean }) {
  const [dragActive, setDragActive] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true)
    } else if (e.type === 'dragleave') {
      setDragActive(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)

    const files = Array.from(e.dataTransfer.files).filter(
      (file) => file.type === 'application/pdf' && file.size <= 50 * 1024 * 1024
    )

    if (files.length > 0) {
      onFilesSelected(files as File[])
    }
  }

  return (
    <div
      onDragEnter={handleDrag}
      onDragLeave={handleDrag}
      onDragOver={handleDrag}
      onDrop={handleDrop}
      onClick={() => fileInputRef.current?.click()}
      className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
        dragActive
          ? 'border-blue-500 bg-blue-500 bg-opacity-10'
          : 'border-gray-600 hover:border-gray-500 bg-[#111827] hover:bg-opacity-50'
      }`}
    >
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".pdf"
        onChange={(e) => {
          const files = Array.from(e.target.files || []).filter(
            (file) => file.type === 'application/pdf' && file.size <= 50 * 1024 * 1024
          )
          if (files.length > 0) {
            onFilesSelected(files)
          }
        }}
        className="hidden"
      />

      <Upload className="mx-auto mb-3 text-blue-500" size={32} />
      <p className="text-white font-medium mb-1">Drag PDFs here or click to upload</p>
      <p className="text-gray-400 text-sm">Maximum 50MB per file • PDF only</p>

      {isLoading && (
        <div className="mt-3 flex items-center justify-center gap-2 text-blue-400">
          <Loader2 size={16} className="animate-spin" />
          <span className="text-sm">Processing files...</span>
        </div>
      )}
    </div>
  )
}

// Main Home Page
export default function Home() {
  const [activeTab, setActiveTab] = useState('search')
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [inputValue, setInputValue] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [documents, setDocuments] = useState<Document[]>([])
  const [sessionId, setSessionId] = useState(`session-${Date.now()}`)
  const scrollAreaRef = useRef<HTMLDivElement>(null)

  // Auto-scroll to bottom of chat
  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollElement = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]')
      if (scrollElement) {
        scrollElement.scrollTop = scrollElement.scrollHeight
      }
    }
  }, [messages])

  // Handle search query
  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!inputValue.trim()) return

    // Add user message
    const userMessage: ChatMessage = {
      id: `msg-${Date.now()}`,
      type: 'user',
      content: inputValue,
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, userMessage])
    setInputValue('')
    setIsLoading(true)

    try {
      // Build context from previous messages
      const context = messages
        .map((msg) => `${msg.type === 'user' ? 'User' : 'Assistant'}: ${msg.content}`)
        .join('\n')

      const fullPrompt = context
        ? `${context}\n\nUser: ${inputValue}`
        : inputValue

      // Call the AI Agent
      const result = await callAIAgent(fullPrompt, AGENT_ID, {
        session_id: sessionId,
      })

      let responseContent = ''
      let sources: SourceRef[] = []

      if (result.success && result.response) {
        // Handle different response formats
        if (typeof result.response === 'string') {
          responseContent = result.response
        } else if (typeof result.response === 'object') {
          // Extract response text
          if (result.response.message) {
            responseContent = result.response.message
          } else if (result.response.response) {
            responseContent = result.response.response
          } else if (result.response.result) {
            responseContent = JSON.stringify(result.response.result, null, 2)
          } else {
            responseContent = JSON.stringify(result.response, null, 2)
          }

          // Extract sources if available
          if (result.response.sources && Array.isArray(result.response.sources)) {
            sources = result.response.sources.map((src: any) => ({
              documentName: src.documentName || src.document_name || 'Unknown Document',
              pageNumber: src.pageNumber || src.page_number || 1,
              excerpt: src.excerpt || src.text || 'No excerpt available',
              expanded: false,
            }))
          }
        }
      } else {
        responseContent = `Error: ${result.error || 'Failed to get response'}`
      }

      // Add assistant message
      const assistantMessage: ChatMessage = {
        id: `msg-${Date.now()}`,
        type: 'assistant',
        content: responseContent,
        sources: sources.length > 0 ? sources : undefined,
        timestamp: new Date(),
      }

      setMessages((prev) => [...prev, assistantMessage])
    } catch (error) {
      console.error('Search failed:', error)
      const errorMessage: ChatMessage = {
        id: `msg-${Date.now()}`,
        type: 'assistant',
        content: 'An error occurred while processing your query. Please try again.',
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }

  // Handle file upload
  const handleFileUpload = async (files: File[]) => {
    // Add documents to the list with processing status
    const newDocs = files.map((file) => ({
      id: `doc-${Date.now()}-${Math.random()}`,
      name: file.name,
      uploadDate: new Date(),
      status: 'processing' as const,
      pageCount: undefined,
    }))

    setDocuments((prev) => [...prev, ...newDocs])

    // Simulate processing (in production, this would upload to the knowledge base)
    setTimeout(() => {
      setDocuments((prev) =>
        prev.map((doc) => ({
          ...doc,
          status: doc.status === 'processing' ? ('ready' as const) : doc.status,
          pageCount: Math.floor(Math.random() * 50) + 5,
        }))
      )
    }, 2000)
  }

  // Handle document deletion
  const handleDeleteDocument = (docId: string) => {
    setDocuments((prev) => prev.filter((doc) => doc.id !== docId))
  }

  // Copy message to clipboard
  const handleCopyMessage = (content: string) => {
    navigator.clipboard.writeText(content)
  }

  // New search button
  const handleNewSearch = () => {
    setMessages([])
    setInputValue('')
    setSessionId(`session-${Date.now()}`)
  }

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white flex flex-col">
      {/* Header */}
      <header className="bg-[#111827] border-b border-gray-700 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center">
              <FileText size={20} className="text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">Knowledge Search</h1>
              <p className="text-xs text-gray-400">{KNOWLEDGE_BASE_ID}</p>
            </div>
          </div>

          {activeTab === 'search' && messages.length > 0 && (
            <Button
              onClick={handleNewSearch}
              variant="outline"
              className="border-gray-700 hover:bg-[#1a1a2e]"
            >
              <Plus size={16} className="mr-2" />
              New Search
            </Button>
          )}
        </div>
      </header>

      {/* Tabs */}
      <div className="bg-[#111827] border-b border-gray-700">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="max-w-7xl mx-auto px-4">
          <TabsList className="bg-transparent border-b border-gray-700 rounded-none">
            <TabsTrigger
              value="search"
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-blue-500 data-[state=active]:bg-transparent"
            >
              Search
            </TabsTrigger>
            <TabsTrigger
              value="knowledge-base"
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-blue-500 data-[state=active]:bg-transparent"
            >
              Knowledge Base
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        <Tabs value={activeTab} className="h-full flex flex-col">
          {/* Search Tab */}
          <TabsContent value="search" className="flex-1 flex flex-col m-0">
            {messages.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center">
                <FileText size={48} className="text-gray-600 mb-4" />
                <h2 className="text-2xl font-bold text-white mb-2">Ask a Question</h2>
                <p className="text-gray-400 text-center max-w-md">
                  Ask anything about your documents to search your knowledge base
                </p>
              </div>
            ) : (
              <ScrollArea
                ref={scrollAreaRef}
                className="flex-1"
              >
                <div className="max-w-4xl mx-auto px-4 py-6">
                  {messages.map((message) => (
                    <ChatMessageComponent
                      key={message.id}
                      message={message}
                      onCopy={() => handleCopyMessage(message.content)}
                    />
                  ))}

                  {isLoading && (
                    <div className="flex justify-start mb-4">
                      <div className="bg-[#111827] text-white rounded-lg rounded-bl-none px-4 py-3 border border-gray-700">
                        <Loader2 className="animate-spin" size={20} />
                      </div>
                    </div>
                  )}
                </div>
              </ScrollArea>
            )}

            {/* Input Area */}
            <div className="bg-[#111827] border-t border-gray-700 p-4">
              <form onSubmit={handleSearch} className="max-w-4xl mx-auto">
                <div className="flex gap-2">
                  <Input
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    placeholder="Ask anything about your documents..."
                    className="bg-[#0a0a0f] border-gray-700 text-white placeholder:text-gray-500 flex-1"
                    disabled={isLoading}
                  />
                  <Button
                    type="submit"
                    disabled={isLoading || !inputValue.trim()}
                    className="bg-blue-500 hover:bg-blue-600 text-white"
                  >
                    <Send size={16} />
                  </Button>
                </div>
              </form>
            </div>
          </TabsContent>

          {/* Knowledge Base Tab */}
          <TabsContent value="knowledge-base" className="flex-1 flex flex-col m-0">
            <ScrollArea className="flex-1">
              <div className="max-w-4xl mx-auto px-4 py-6">
                {/* Upload Zone */}
                <div className="mb-8">
                  <h2 className="text-xl font-bold text-white mb-4">Upload Documents</h2>
                  <FileUploadZone
                    onFilesSelected={handleFileUpload}
                    isLoading={documents.some((doc) => doc.status === 'processing')}
                  />
                </div>

                <Separator className="my-8 bg-gray-700" />

                {/* Storage Info */}
                {documents.length > 0 && (
                  <div className="mb-6 p-4 bg-[#111827] rounded-lg border border-gray-700">
                    <p className="text-sm text-gray-400">
                      {documents.length} document{documents.length !== 1 ? 's' : ''} •{' '}
                      {documents.reduce((sum, doc) => sum + (doc.pageCount || 0), 0)} pages indexed
                    </p>
                  </div>
                )}

                {/* Document Grid */}
                <div>
                  <h3 className="text-lg font-semibold text-white mb-4">
                    Documents
                    {documents.length > 0 && <span className="text-gray-400 ml-2">({documents.length})</span>}
                  </h3>

                  {documents.length === 0 ? (
                    <div className="text-center py-12">
                      <File size={40} className="text-gray-600 mx-auto mb-3" />
                      <p className="text-gray-400">No documents yet. Upload PDFs to get started.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {documents.map((doc) => (
                        <SourceCard
                          key={doc.id}
                          source={doc}
                          onDelete={handleDeleteDocument}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </ScrollArea>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
