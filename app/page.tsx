"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { X, Trash2, Edit, Plus, Search, BookOpen, LogOut, Loader2 } from "lucide-react"
import { useAuth } from "@/contexts/auth-context" // Seu hook de autenticação
import { createClient } from "@supabase/supabase-js"

// Conexão com o Supabase usando as chaves públicas seguras para o cliente
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
)

// A interface para definir o tipo de um produto
interface Product {
  id: number
  user_email: string
  produto_nome: string
  produto_descricao: string
  produto_preco: number
  produto_categoria: string
}

export default function CrudEducativo() {
  const { session, logout, loading: authLoading } = useAuth()
  const router = useRouter()

  const [isWelcomeCardVisible, setIsWelcomeCardVisible] = useState(true); // Renomeado para clareza
  const [products, setProducts] = useState<Product[]>([])
  const [dataLoading, setDataLoading] = useState(true)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    price: "",
    category: "",
  })

  // Função para buscar os produtos do banco de dados
  const fetchProducts = async () => {
    if (!session) return; // Garante que a sessão exista
    setDataLoading(true)
    const { data, error } = await supabase
      .from("Crud")
      .select("*")
      .eq("user_email", session.user.email)

    if (error) {
      console.error("Erro ao buscar produtos:", error)
      setProducts([])
    } else {
      setProducts(data)
    }
    setDataLoading(false)
  }

  // Efeito para buscar os dados quando a sessão estiver disponível
  useEffect(() => {
    if (session) {
      fetchProducts()
    }
  }, [session])

  // Efeito para redirecionar se não houver sessão
  useEffect(() => {
    if (!authLoading && !session) {
      router.push("/login")
    }
  }, [session, authLoading, router])

  // Tela de carregamento enquanto a autenticação verifica
  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  // Se não houver sessão, não renderiza nada (será redirecionado)
  if (!session) {
    return null
  }

  const filteredProducts = products.filter(
    (product) =>
      product.produto_nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.produto_categoria.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  // Função para CRIAR um novo produto
  const handleCreate = async () => {
    if (!formData.name || !formData.price || !session?.user) return

    const newProductData = {
      user_email: session.user.email!,
      produto_nome: formData.name,
      produto_descricao: formData.description,
      produto_preco: Number.parseFloat(formData.price),
      produto_categoria: formData.category || "Geral",
    }

    const { data, error } = await supabase.from("Crud").insert(newProductData).select()

    if (error) {
      console.error("Error creating product:", error)
      alert(`Erro ao criar produto: ${error.message}`)
      return
    }

    if (data) {
      setProducts([data[0], ...products])
    }
    setFormData({ name: "", description: "", price: "", category: "" })
  }

  // Função para ATUALIZAR um produto
  const handleUpdate = async () => {
    if (!editingProduct || !formData.name || !formData.price) return

    const updatedProductData = {
      produto_nome: formData.name,
      produto_descricao: formData.description,
      produto_preco: Number.parseFloat(formData.price),
      produto_categoria: formData.category || "Geral",
    }
    
    const { data, error } = await supabase
      .from("Crud")
      .update(updatedProductData)
      .eq("id", editingProduct.id)
      .select()

    if (error) {
      console.error("Error updating product:", error)
      alert(`Erro ao atualizar produto: ${error.message}`)
      return
    }

    if(data) {
      setProducts(products.map((p) => (p.id === editingProduct.id ? data[0] : p)))
    }
    setEditingProduct(null)
    setFormData({ name: "", description: "", price: "", category: "" })
  }

  // Função para DELETAR um produto
  const handleDelete = async (id: number) => {
    const { error } = await supabase
      .from("Crud")
      .delete()
      .eq("id", id)

    if (error) {
      console.error("Error deleting product:", error)
      alert(`Erro ao deletar produto: ${error.message}`)
      return
    }
    setProducts(products.filter((product) => product.id !== id))
  }
  
  // Funções auxiliares do formulário
  const handleEdit = (product: Product) => {
    setEditingProduct(product)
    setFormData({
      name: product.produto_nome,
      description: product.produto_descricao,
      price: product.produto_preco.toString(),
      category: product.produto_categoria,
    })
  }

  const cancelEdit = () => {
    setEditingProduct(null)
    setFormData({ name: "", description: "", price: "", category: "" })
  }

  const handleLogout = () => {
    logout()
    router.push("/login")
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <BookOpen className="h-8 w-8 text-primary" />
              <div>
                <h1 className="text-3xl font-bold text-foreground">CRUD</h1>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-3">
                <Avatar className="h-10 w-10">
                  <AvatarImage src={session.user.user_metadata?.avatar_url || ""} alt={session.user.user_metadata?.name || ""} />
                  <AvatarFallback className="bg-primary text-primary-foreground">
                    {(session.user.user_metadata?.name || session.user.email || "U").charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="text-right">
                  <p className="text-sm font-medium">{session.user.user_metadata?.name || 'Usuário'}</p>
                  <p className="text-xs text-muted-foreground">{session.user.email}</p>
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={handleLogout}>
                <LogOut className="h-4 w-4 mr-2" />
                Sair
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="container mx-auto px-4 py-8">

        {/* --- SEÇÃO CORRIGIDA --- */}
        {isWelcomeCardVisible && (
          <div className="mb-8">
            {/* A classe "relative" não é mais necessária aqui se o botão não for absoluto */}
            <Card className="h-16 bg-gradient-to-r from-primary/10 to-secondary/10 border-primary/20">
              {/* p-4: Padding menor em todos os lados.
                flex: Ativa o Flexbox.
                items-center: Centraliza verticalmente os itens.
                justify-between: Coloca um item no início e o outro no fim.
              */}
              <CardContent className="h-full px-2 py-2 flex items-center justify-between">
                <h2 className="text-lg font-semibold"> {/* Fonte diminuída para text-lg */}
                  Bem-vindo, {session.user.user_metadata?.name || 'usuário'}!
                </h2>
                <button
                  onClick={() => setIsWelcomeCardVisible(false)}
                  // Classes de posicionamento (absolute, top, right) removidas
                  className="p-1 rounded-full text-secondary-foreground/120 hover:text-secondary-foreground hover:bg-primary/80 transition-colors"
                  aria-label="Fechar"
                >
                  <X className="h-5 w-5" />
                </button>
              </CardContent>
            </Card>
          </div>
          )}
        {/* --- FIM DA SEÇÃO CORRIGIDA --- */}


        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Formulário CREATE/UPDATE */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                {editingProduct ? (
                  <> <Edit className="h-5 w-5 text-yellow-500" /> Atualizar Produto </>
                ) : (
                  <> <Plus className="h-5 w-5 text-green-500" /> Criar Novo Produto </>
                )}
              </CardTitle>
              <CardDescription>
                {editingProduct ? "Edite as informações do produto" : "Adicione um novo produto"}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="name">Nome do Produto</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Digite o nome do produto"
                />
              </div>
              <div>
                <Label htmlFor="description">Descrição</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Descreva o produto"
                  rows={3}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="price">Preço (R$)</Label>
                  <Input
                    id="price"
                    type="number"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <Label htmlFor="category">Categoria</Label>
                  <Input
                    id="category"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    placeholder="Ex: Eletrônicos"
                  />
                </div>
              </div>
              <div className="flex gap-2 pt-2">
                {editingProduct ? (
                  <>
                    <Button onClick={handleUpdate} className="flex-1">
                      <Edit className="h-4 w-4 mr-2" />
                      Atualizar
                    </Button>
                    <Button variant="outline" onClick={cancelEdit}>
                      Cancelar
                    </Button>
                  </>
                ) : (
                  <Button onClick={handleCreate} className="w-full">
                    <Plus className="h-4 w-4 mr-2" />
                    Criar Produto
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Lista de Produtos READ/DELETE */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Search className="h-5 w-5 text-blue-500" />
                Lista de Produtos
              </CardTitle>
              <CardDescription>Visualize, busque e gerencie seus produtos</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="mb-4">
                <Input
                  placeholder="Buscar produtos..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full"
                />
              </div>
              <div className="space-y-3 max-h-[28rem] overflow-y-auto pr-2">
                {dataLoading ? (
                  <div className="text-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin mx-auto text-primary" />
                    <p className="text-muted-foreground mt-2">Carregando produtos...</p>
                  </div>
                ) : filteredProducts.length === 0 ? (
                  <div className="text-center text-muted-foreground py-8">
                    <p>
                      {searchTerm ? "Nenhum produto encontrado" : "Você ainda não cadastrou nenhum produto."}
                    </p>
                  </div>
                ) : (
                  filteredProducts.map((product) => (
                    <div key={product.id} className="border rounded-lg p-4 hover:bg-muted/50 transition-colors">
                      <div className="flex justify-between items-start mb-2">
                        <h3 className="font-semibold">{product.produto_nome}</h3>
                        <Badge variant="secondary">{product.produto_categoria}</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mb-2">{product.produto_descricao}</p>
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-primary">R$ {product.produto_preco.toFixed(2)}</span>
                        <div className="flex gap-2">
                          <Button size="icon" variant="outline" onClick={() => handleEdit(product)}>
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button size="icon" variant="destructive" onClick={() => handleDelete(product.id)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Estatísticas */}
        <Card className="mt-8">
          <CardHeader>
            <CardTitle>Estatísticas</CardTitle>
            <CardDescription>Acompanhe os dados do seu inventário</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="text-center p-4 rounded-lg bg-primary/10">
                <div className="text-2xl font-bold text-primary">{products.length}</div>
                <div className="text-sm text-muted-foreground">Total de Produtos</div>
              </div>
              <div className="text-center p-4 rounded-lg bg-secondary/10">
                <div className="text-2xl font-bold text-secondary">{new Set(products.map((p) => p.produto_categoria)).size}</div>
                <div className="text-sm text-muted-foreground">Categorias Únicas</div>
              </div>
              <div className="text-center p-4 rounded-lg bg-green-500/10">
                <div className="text-2xl font-bold text-green-600">
                  R$ {products.reduce((sum, p) => sum + p.produto_preco, 0).toFixed(2)}
                </div>
                <div className="text-sm text-muted-foreground">Valor Total</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  )
} 