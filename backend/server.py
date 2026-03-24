from fastapi import FastAPI, APIRouter, HTTPException, Query
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime
from bson import ObjectId

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Helper function to convert ObjectId to string
def serialize_doc(doc):
    if doc and "_id" in doc:
        doc["_id"] = str(doc["_id"])
    return doc

# ==================== MODELS ====================

class ItemBase(BaseModel):
    name: str
    category: str
    image: Optional[str] = None
    description: Optional[str] = None

class ConsumableItem(ItemBase):
    unit_price: float

class InfrastructureItem(ItemBase):
    daily_rate: float

class StudioItem(ItemBase):
    daily_rate: float
    location: Optional[str] = None

class FotografiaItem(ItemBase):
    daily_rate: float

class IluminacaoItem(ItemBase):
    daily_rate: float

class ServiceItem(ItemBase):
    price: float

class CrewItem(ItemBase):
    daily_rate: float

class SelectedItem(BaseModel):
    item_id: str
    name: str
    quantity: int
    price: float
    category: str
    item_type: str  # 'studio', 'fotografia', 'iluminacao', 'service', 'crew', 'infrastructure', 'consumable'

class Project(BaseModel):
    id: Optional[str] = None
    name: str
    client_name: Optional[str] = "Cliente"
    selected_items: List[SelectedItem] = []
    total_cost: float
    status: str = "Rascunho"  # Rascunho, Enviado, Aprovado
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

class ProjectCreate(BaseModel):
    name: str
    client_name: Optional[str] = "Cliente"
    selected_items: List[SelectedItem]
    total_cost: float
    status: str = "Rascunho"

# ==================== SEED DATA ====================

async def seed_data():
    """Seed the database with initial data"""
    
    # Check if data already exists
    consumables_count = await db.consumables.count_documents({})
    if consumables_count > 0:
        return  # Data already seeded
    
    # Consumables data
    consumables = [
        {"name": "Fita zebrada 200m", "category": "fitas", "unit_price": 14.0, "description": "Fita zebrada para sinalização", "image": ""},
        {"name": "Fita crepe branca 45x40", "category": "fitas", "unit_price": 17.0, "description": "Fita crepe branca", "image": ""},
        {"name": "Fita crepe preta 45x40", "category": "fitas", "unit_price": 24.0, "description": "Fita crepe preta", "image": ""},
        {"name": "Fita gaffer preta 48x50", "category": "fitas", "unit_price": 110.0, "description": "Fita gaffer profissional", "image": ""},
        {"name": "Fita dupla face 45x30", "category": "fitas", "unit_price": 70.0, "description": "Fita dupla face", "image": ""},
        {"name": "Silvertape 48x50", "category": "fitas", "unit_price": 70.0, "description": "Fita prateada multiuso", "image": ""},
        {"name": "Abraçadeira nylon 4.8x390 (pct 100)", "category": "fixacao", "unit_price": 60.0, "description": "Abraçadeiras de nylon", "image": ""},
        {"name": "Abraçadeira nylon 3.6x250 (pct 100)", "category": "fixacao", "unit_price": 30.0, "description": "Abraçadeiras de nylon", "image": ""},
        {"name": "Arame galvanizado", "category": "fixacao", "unit_price": 36.0, "description": "Arame galvanizado", "image": ""},
        {"name": "Cinefoil", "category": "iluminacao", "unit_price": 700.0, "description": "Folha para controle de luz", "image": ""},
        {"name": "Capa de chuva", "category": "producao", "unit_price": 5.3, "description": "Capa de chuva descartável", "image": ""},
        {"name": "Papel ondulado (bobina)", "category": "producao", "unit_price": 350.0, "description": "Papel ondulado em bobina", "image": ""},
        {"name": "Pano brim branco (30m)", "category": "producao", "unit_price": 890.0, "description": "Tecido brim branco", "image": ""},
        {"name": "Pano brim preto (30m)", "category": "producao", "unit_price": 890.0, "description": "Tecido brim preto", "image": ""},
        {"name": "Papel interfolha (1000 folhas)", "category": "higiene", "unit_price": 15.0, "description": "Papel toalha interfolha", "image": ""},
        {"name": "Papel higiênico (4 rolos)", "category": "higiene", "unit_price": 8.0, "description": "Papel higiênico", "image": ""},
        {"name": "Protetor solar", "category": "higiene", "unit_price": 55.0, "description": "Protetor solar", "image": ""},
        {"name": "Repelente spray 100ml", "category": "higiene", "unit_price": 40.0, "description": "Repelente de insetos", "image": ""},
        {"name": "Pano de chão", "category": "limpeza", "unit_price": 3.2, "description": "Pano para limpeza", "image": ""},
        {"name": "Flanela", "category": "limpeza", "unit_price": 2.75, "description": "Flanela para limpeza", "image": ""},
        {"name": "Saco de lixo 100L (25 un)", "category": "limpeza", "unit_price": 40.0, "description": "Sacos de lixo grandes", "image": ""},
        {"name": "Desinfetante 2L", "category": "limpeza", "unit_price": 12.5, "description": "Desinfetante", "image": ""},
        {"name": "Álcool 70% 1L", "category": "limpeza", "unit_price": 12.5, "description": "Álcool 70%", "image": ""},
        {"name": "Água sanitária 2L", "category": "limpeza", "unit_price": 7.0, "description": "Água sanitária", "image": ""},
        {"name": "Esponja de louça", "category": "cozinha", "unit_price": 1.5, "description": "Esponja para louça", "image": ""},
        {"name": "Chapa de isopor", "category": "cenografia", "unit_price": 67.0, "description": "Chapa de isopor", "image": ""}
    ]
    
    # Infrastructure data
    infrastructure = [
        {"name": "Pranchão dobrável", "category": "producao", "daily_rate": 16.0, "description": "Mesa dobrável", "image": ""},
        {"name": "Pranchão madeira", "category": "producao", "daily_rate": 16.0, "description": "Mesa de madeira", "image": ""},
        {"name": "Pranchão mini", "category": "producao", "daily_rate": 13.0, "description": "Mesa pequena", "image": ""},
        {"name": "Cooler", "category": "apoio", "daily_rate": 37.0, "description": "Cooler térmico", "image": ""},
        {"name": "Balde limpeza", "category": "limpeza", "daily_rate": 3.1, "description": "Balde para limpeza", "image": ""},
        {"name": "Banquinho", "category": "mobiliario", "daily_rate": 1.6, "description": "Banquinho", "image": ""},
        {"name": "Cadeira plástica", "category": "mobiliario", "daily_rate": 2.1, "description": "Cadeira de plástico", "image": ""},
        {"name": "Cadeira diretor", "category": "mobiliario", "daily_rate": 20.0, "description": "Cadeira de diretor", "image": ""},
        {"name": "Barraca pantográfica 3x3", "category": "estrutura", "daily_rate": 73.5, "description": "Tenda 3x3m", "image": ""},
        {"name": "Guarda-sol", "category": "estrutura", "daily_rate": 42.0, "description": "Guarda-sol", "image": ""},
        {"name": "Tripé luva pino", "category": "iluminacao", "daily_rate": 26.5, "description": "Tripé para iluminação", "image": ""},
        {"name": "Tripé pino", "category": "iluminacao", "daily_rate": 16.0, "description": "Tripé simples", "image": ""},
        {"name": "Set light", "category": "iluminacao", "daily_rate": 21.0, "description": "Kit de iluminação", "image": ""},
        {"name": "Sistema de PA com microfone", "category": "audio", "daily_rate": 263.0, "description": "Sistema de som", "image": ""},
        {"name": "Ventilador", "category": "climatizacao", "daily_rate": 48.0, "description": "Ventilador", "image": ""},
        {"name": "Saco de areia", "category": "seguranca", "daily_rate": 6.3, "description": "Saco de areia", "image": ""},
        {"name": "Cone de sinalização", "category": "seguranca", "daily_rate": 10.5, "description": "Cone de trânsito", "image": ""},
        {"name": "Extensão elétrica", "category": "eletrica", "daily_rate": 11.0, "description": "Extensão elétrica", "image": ""},
        {"name": "Transformador 3000W", "category": "eletrica", "daily_rate": 48.0, "description": "Transformador de energia", "image": ""},
        {"name": "Arara de roupas", "category": "camarim", "daily_rate": 36.5, "description": "Arara para roupas", "image": ""},
        {"name": "Espelho camarim", "category": "camarim", "daily_rate": 110.0, "description": "Espelho com iluminação", "image": ""},
        {"name": "Cadeira maquiagem", "category": "camarim", "daily_rate": 42.0, "description": "Cadeira para maquiagem", "image": ""},
        {"name": "Steamer", "category": "camarim", "daily_rate": 73.5, "description": "Vaporizador de roupas", "image": ""},
        {"name": "Ferro de passar", "category": "camarim", "daily_rate": 11.0, "description": "Ferro de passar", "image": ""},
        {"name": "Lixeira metálica", "category": "limpeza", "daily_rate": 19.0, "description": "Lixeira de metal", "image": ""},
        {"name": "Rádio de comunicação", "category": "comunicacao", "daily_rate": 18.0, "description": "Rádio comunicador", "image": ""},
        {"name": "Modem internet 5G", "category": "internet", "daily_rate": 200.0, "description": "Modem 5G", "image": ""}
    ]
    
    # Studios
    studios = [
        {"name": "Estúdio A - Grande", "category": "estudio", "daily_rate": 1500.0, "description": "Estúdio amplo de 200m²", "location": "São Paulo", "image": ""},
        {"name": "Estúdio B - Médio", "category": "estudio", "daily_rate": 900.0, "description": "Estúdio de 100m²", "location": "São Paulo", "image": ""},
        {"name": "Estúdio C - Compacto", "category": "estudio", "daily_rate": 600.0, "description": "Estúdio de 50m²", "location": "São Paulo", "image": ""},
        {"name": "Estúdio Externo - Jardim", "category": "estudio", "daily_rate": 1200.0, "description": "Área externa com jardim", "location": "São Paulo", "image": ""}
    ]
    
    # Fotografia
    fotografia = [
        {"name": "Câmera Canon EOS R5", "category": "cameras", "daily_rate": 450.0, "description": "Câmera mirrorless profissional", "image": ""},
        {"name": "Lente 24-70mm f/2.8", "category": "lentes", "daily_rate": 180.0, "description": "Lente zoom padrão", "image": ""},
        {"name": "Lente 70-200mm f/2.8", "category": "lentes", "daily_rate": 220.0, "description": "Lente telefoto", "image": ""},
        {"name": "Tripé Manfrotto", "category": "suporte", "daily_rate": 80.0, "description": "Tripé profissional", "image": ""},
        {"name": "Drone DJI Mavic 3", "category": "aereo", "daily_rate": 550.0, "description": "Drone profissional", "image": ""}
    ]
    
    # Iluminação
    iluminacao = [
        {"name": "Flash Godox AD600", "category": "flash", "daily_rate": 280.0, "description": "Flash de estúdio portátil", "image": ""},
        {"name": "Rádio de flash", "category": "controle", "daily_rate": 45.0, "description": "Trigger para flash", "image": ""},
        {"name": "Balão chinês 80cm", "category": "modificadores", "daily_rate": 120.0, "description": "Difusor de luz", "image": ""},
        {"name": "Softbox 90x90cm", "category": "modificadores", "daily_rate": 90.0, "description": "Caixa de luz", "image": ""},
        {"name": "Beauty dish 55cm", "category": "modificadores", "daily_rate": 110.0, "description": "Refletor parabólico", "image": ""},
        {"name": "Rebatedor 5 em 1", "category": "modificadores", "daily_rate": 35.0, "description": "Rebatedor dobrável", "image": ""}
    ]
    
    # Services
    services = [
        {"name": "Catering Básico", "category": "alimentacao", "price": 450.0, "description": "Café da manhã e almoço", "image": ""},
        {"name": "Catering Premium", "category": "alimentacao", "price": 850.0, "description": "Refeições completas", "image": ""},
        {"name": "Transporte de equipamentos", "category": "logistica", "price": 350.0, "description": "Van com motorista", "image": ""},
        {"name": "Seguro de equipamentos", "category": "seguro", "price": 200.0, "description": "Seguro por dia", "image": ""}
    ]
    
    # Crew
    crew = [
        {"name": "Fotógrafo Sênior", "category": "fotografia", "daily_rate": 1200.0, "description": "Fotógrafo profissional", "image": ""},
        {"name": "Assistente de Fotografia", "category": "fotografia", "daily_rate": 450.0, "description": "Assistente técnico", "image": ""},
        {"name": "Produtor de Set", "category": "producao", "daily_rate": 800.0, "description": "Coordenação do set", "image": ""},
        {"name": "Maquiador(a)", "category": "beleza", "daily_rate": 650.0, "description": "Maquiagem profissional", "image": ""},
        {"name": "Hair Stylist", "category": "beleza", "daily_rate": 650.0, "description": "Cabelo profissional", "image": ""}
    ]
    
    # Insert all data
    if consumables:
        await db.consumables.insert_many(consumables)
    if infrastructure:
        await db.infrastructure.insert_many(infrastructure)
    if studios:
        await db.studios.insert_many(studios)
    if fotografia:
        await db.fotografia.insert_many(fotografia)
    if iluminacao:
        await db.iluminacao.insert_many(iluminacao)
    if services:
        await db.services.insert_many(services)
    if crew:
        await db.crew.insert_many(crew)
    
    logger.info("Database seeded successfully")

# ==================== ENDPOINTS ====================

@api_router.get("/")
async def root():
    return {"message": "Studio Rental API"}

# Consumables
@api_router.get("/consumables")
async def get_consumables(
    category: Optional[str] = Query(None),
    sort_by: Optional[str] = Query(None),  # 'price_asc', 'price_desc', 'name_asc', 'name_desc'
):
    query = {}
    if category:
        query["category"] = category
    
    sort_field = None
    sort_order = 1
    
    if sort_by:
        if sort_by == "price_asc":
            sort_field = "unit_price"
            sort_order = 1
        elif sort_by == "price_desc":
            sort_field = "unit_price"
            sort_order = -1
        elif sort_by == "name_asc":
            sort_field = "name"
            sort_order = 1
        elif sort_by == "name_desc":
            sort_field = "name"
            sort_order = -1
    
    if sort_field:
        items = await db.consumables.find(query).sort(sort_field, sort_order).to_list(1000)
    else:
        items = await db.consumables.find(query).to_list(1000)
    
    return [serialize_doc(item) for item in items]

@api_router.get("/consumables/categories")
async def get_consumable_categories():
    categories = await db.consumables.distinct("category")
    return {"categories": categories}

# Infrastructure
@api_router.get("/infrastructure")
async def get_infrastructure(
    category: Optional[str] = Query(None),
    sort_by: Optional[str] = Query(None),
):
    query = {}
    if category:
        query["category"] = category
    
    sort_field = None
    sort_order = 1
    
    if sort_by:
        if sort_by == "price_asc":
            sort_field = "daily_rate"
            sort_order = 1
        elif sort_by == "price_desc":
            sort_field = "daily_rate"
            sort_order = -1
        elif sort_by == "name_asc":
            sort_field = "name"
            sort_order = 1
        elif sort_by == "name_desc":
            sort_field = "name"
            sort_order = -1
    
    if sort_field:
        items = await db.infrastructure.find(query).sort(sort_field, sort_order).to_list(1000)
    else:
        items = await db.infrastructure.find(query).to_list(1000)
    
    return [serialize_doc(item) for item in items]

@api_router.get("/infrastructure/categories")
async def get_infrastructure_categories():
    categories = await db.infrastructure.distinct("category")
    return {"categories": categories}

# Studios
@api_router.get("/studios")
async def get_studios():
    items = await db.studios.find().to_list(1000)
    return [serialize_doc(item) for item in items]

# Fotografia
@api_router.get("/fotografia")
async def get_fotografia():
    items = await db.fotografia.find().to_list(1000)
    return [serialize_doc(item) for item in items]

# Iluminação
@api_router.get("/iluminacao")
async def get_iluminacao():
    items = await db.iluminacao.find().to_list(1000)
    return [serialize_doc(item) for item in items]

# Services
@api_router.get("/services")
async def get_services():
    items = await db.services.find().to_list(1000)
    return [serialize_doc(item) for item in items]

# Crew
@api_router.get("/crew")
async def get_crew():
    items = await db.crew.find().to_list(1000)
    return [serialize_doc(item) for item in items]

# Projects
@api_router.post("/projects")
async def create_project(project: ProjectCreate):
    project_dict = project.dict()
    project_dict["created_at"] = datetime.utcnow()
    project_dict["updated_at"] = datetime.utcnow()
    
    result = await db.projects.insert_one(project_dict)
    project_dict["_id"] = str(result.inserted_id)
    
    return serialize_doc(project_dict)

@api_router.get("/projects")
async def get_projects():
    projects = await db.projects.find().sort("created_at", -1).to_list(1000)
    return [serialize_doc(project) for project in projects]

@api_router.get("/projects/{project_id}")
async def get_project(project_id: str):
    try:
        project = await db.projects.find_one({"_id": ObjectId(project_id)})
        if not project:
            raise HTTPException(status_code=404, detail="Projeto não encontrado")
        return serialize_doc(project)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@api_router.put("/projects/{project_id}")
async def update_project(project_id: str, project: ProjectCreate):
    try:
        project_dict = project.dict()
        project_dict["updated_at"] = datetime.utcnow()
        
        result = await db.projects.update_one(
            {"_id": ObjectId(project_id)},
            {"$set": project_dict}
        )
        
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Projeto não encontrado")
        
        updated_project = await db.projects.find_one({"_id": ObjectId(project_id)})
        return serialize_doc(updated_project)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("startup")
async def startup_event():
    await seed_data()
    logger.info("Application started")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
