#!/usr/bin/env python3
"""
Backend API Testing Script for Studio Rental Application
Tests all API endpoints with comprehensive validation
"""

import requests
import json
import sys
from typing import Dict, List, Any

# Backend URL from environment
BACKEND_URL = "https://studio-book-2.preview.emergentagent.com/api"

class APITester:
    def __init__(self, base_url: str):
        self.base_url = base_url
        self.session = requests.Session()
        self.test_results = []
        self.created_project_id = None
        
    def log_test(self, endpoint: str, status: str, message: str, details: Dict = None):
        """Log test results"""
        result = {
            "endpoint": endpoint,
            "status": status,
            "message": message,
            "details": details or {}
        }
        self.test_results.append(result)
        print(f"[{status}] {endpoint}: {message}")
        if details:
            print(f"    Details: {details}")
    
    def test_consumables_endpoint(self):
        """Test GET /api/consumables with various parameters"""
        print("\n=== Testing Consumables Endpoints ===")
        
        # Test basic endpoint
        try:
            response = self.session.get(f"{self.base_url}/consumables")
            if response.status_code == 200:
                data = response.json()
                if len(data) == 26:
                    # Verify structure
                    sample_item = data[0]
                    required_fields = ['_id', 'name', 'category', 'unit_price', 'description']
                    missing_fields = [field for field in required_fields if field not in sample_item]
                    
                    if not missing_fields:
                        self.log_test("GET /api/consumables", "PASS", f"Returns {len(data)} consumable items with correct structure")
                    else:
                        self.log_test("GET /api/consumables", "FAIL", f"Missing fields: {missing_fields}")
                else:
                    self.log_test("GET /api/consumables", "FAIL", f"Expected 26 items, got {len(data)}")
            else:
                self.log_test("GET /api/consumables", "FAIL", f"HTTP {response.status_code}: {response.text}")
        except Exception as e:
            self.log_test("GET /api/consumables", "ERROR", str(e))
        
        # Test category filter
        try:
            response = self.session.get(f"{self.base_url}/consumables?category=fitas")
            if response.status_code == 200:
                data = response.json()
                fitas_items = [item for item in data if item['category'] == 'fitas']
                if len(fitas_items) == len(data) and len(data) > 0:
                    self.log_test("GET /api/consumables?category=fitas", "PASS", f"Returns {len(data)} fitas items")
                else:
                    self.log_test("GET /api/consumables?category=fitas", "FAIL", "Category filter not working correctly")
            else:
                self.log_test("GET /api/consumables?category=fitas", "FAIL", f"HTTP {response.status_code}")
        except Exception as e:
            self.log_test("GET /api/consumables?category=fitas", "ERROR", str(e))
        
        # Test sorting
        try:
            response = self.session.get(f"{self.base_url}/consumables?sort_by=price_asc")
            if response.status_code == 200:
                data = response.json()
                prices = [item['unit_price'] for item in data]
                is_sorted = all(prices[i] <= prices[i+1] for i in range(len(prices)-1))
                if is_sorted:
                    self.log_test("GET /api/consumables?sort_by=price_asc", "PASS", "Price ascending sort working")
                else:
                    self.log_test("GET /api/consumables?sort_by=price_asc", "FAIL", "Price sorting not working")
            else:
                self.log_test("GET /api/consumables?sort_by=price_asc", "FAIL", f"HTTP {response.status_code}")
        except Exception as e:
            self.log_test("GET /api/consumables?sort_by=price_asc", "ERROR", str(e))
        
        # Test combined filter and sort
        try:
            response = self.session.get(f"{self.base_url}/consumables?category=limpeza&sort_by=name_desc")
            if response.status_code == 200:
                data = response.json()
                # Check all items are limpeza category
                limpeza_items = [item for item in data if item['category'] == 'limpeza']
                if len(limpeza_items) == len(data) and len(data) > 0:
                    # Check name sorting (descending)
                    names = [item['name'] for item in data]
                    is_sorted = all(names[i] >= names[i+1] for i in range(len(names)-1))
                    if is_sorted:
                        self.log_test("GET /api/consumables?category=limpeza&sort_by=name_desc", "PASS", 
                                    f"Combined filter and sort working, {len(data)} items")
                    else:
                        self.log_test("GET /api/consumables?category=limpeza&sort_by=name_desc", "FAIL", 
                                    "Name descending sort not working")
                else:
                    self.log_test("GET /api/consumables?category=limpeza&sort_by=name_desc", "FAIL", 
                                "Category filter not working")
            else:
                self.log_test("GET /api/consumables?category=limpeza&sort_by=name_desc", "FAIL", f"HTTP {response.status_code}")
        except Exception as e:
            self.log_test("GET /api/consumables?category=limpeza&sort_by=name_desc", "ERROR", str(e))
    
    def test_consumables_categories(self):
        """Test GET /api/consumables/categories"""
        try:
            response = self.session.get(f"{self.base_url}/consumables/categories")
            if response.status_code == 200:
                data = response.json()
                if 'categories' in data and isinstance(data['categories'], list):
                    categories = data['categories']
                    expected_categories = ['fitas', 'fixacao', 'iluminacao', 'producao', 'higiene', 'limpeza', 'cozinha', 'cenografia']
                    found_categories = set(categories)
                    expected_set = set(expected_categories)
                    
                    if expected_set.issubset(found_categories):
                        self.log_test("GET /api/consumables/categories", "PASS", 
                                    f"Returns {len(categories)} categories including expected ones")
                    else:
                        missing = expected_set - found_categories
                        self.log_test("GET /api/consumables/categories", "FAIL", 
                                    f"Missing expected categories: {missing}")
                else:
                    self.log_test("GET /api/consumables/categories", "FAIL", "Invalid response format")
            else:
                self.log_test("GET /api/consumables/categories", "FAIL", f"HTTP {response.status_code}")
        except Exception as e:
            self.log_test("GET /api/consumables/categories", "ERROR", str(e))
    
    def test_infrastructure_endpoint(self):
        """Test GET /api/infrastructure with various parameters"""
        print("\n=== Testing Infrastructure Endpoints ===")
        
        # Test basic endpoint
        try:
            response = self.session.get(f"{self.base_url}/infrastructure")
            if response.status_code == 200:
                data = response.json()
                if len(data) == 27:
                    # Verify structure
                    sample_item = data[0]
                    required_fields = ['_id', 'name', 'category', 'daily_rate', 'description']
                    missing_fields = [field for field in required_fields if field not in sample_item]
                    
                    if not missing_fields:
                        self.log_test("GET /api/infrastructure", "PASS", f"Returns {len(data)} infrastructure items with correct structure")
                    else:
                        self.log_test("GET /api/infrastructure", "FAIL", f"Missing fields: {missing_fields}")
                else:
                    self.log_test("GET /api/infrastructure", "FAIL", f"Expected 27 items, got {len(data)}")
            else:
                self.log_test("GET /api/infrastructure", "FAIL", f"HTTP {response.status_code}: {response.text}")
        except Exception as e:
            self.log_test("GET /api/infrastructure", "ERROR", str(e))
        
        # Test category filter
        try:
            response = self.session.get(f"{self.base_url}/infrastructure?category=mobiliario")
            if response.status_code == 200:
                data = response.json()
                mobiliario_items = [item for item in data if item['category'] == 'mobiliario']
                if len(mobiliario_items) == len(data) and len(data) > 0:
                    self.log_test("GET /api/infrastructure?category=mobiliario", "PASS", f"Returns {len(data)} mobiliario items")
                else:
                    self.log_test("GET /api/infrastructure?category=mobiliario", "FAIL", "Category filter not working correctly")
            else:
                self.log_test("GET /api/infrastructure?category=mobiliario", "FAIL", f"HTTP {response.status_code}")
        except Exception as e:
            self.log_test("GET /api/infrastructure?category=mobiliario", "ERROR", str(e))
        
        # Test price descending sort
        try:
            response = self.session.get(f"{self.base_url}/infrastructure?sort_by=price_desc")
            if response.status_code == 200:
                data = response.json()
                prices = [item['daily_rate'] for item in data]
                is_sorted = all(prices[i] >= prices[i+1] for i in range(len(prices)-1))
                if is_sorted:
                    self.log_test("GET /api/infrastructure?sort_by=price_desc", "PASS", "Price descending sort working")
                else:
                    self.log_test("GET /api/infrastructure?sort_by=price_desc", "FAIL", "Price sorting not working")
            else:
                self.log_test("GET /api/infrastructure?sort_by=price_desc", "FAIL", f"HTTP {response.status_code}")
        except Exception as e:
            self.log_test("GET /api/infrastructure?sort_by=price_desc", "ERROR", str(e))
    
    def test_infrastructure_categories(self):
        """Test GET /api/infrastructure/categories"""
        try:
            response = self.session.get(f"{self.base_url}/infrastructure/categories")
            if response.status_code == 200:
                data = response.json()
                if 'categories' in data and isinstance(data['categories'], list):
                    categories = data['categories']
                    expected_categories = ['producao', 'apoio', 'limpeza', 'mobiliario', 'estrutura', 'iluminacao', 'audio', 'climatizacao', 'seguranca', 'eletrica', 'camarim', 'comunicacao', 'internet']
                    found_categories = set(categories)
                    expected_set = set(expected_categories)
                    
                    if expected_set.issubset(found_categories):
                        self.log_test("GET /api/infrastructure/categories", "PASS", 
                                    f"Returns {len(categories)} categories including expected ones")
                    else:
                        missing = expected_set - found_categories
                        self.log_test("GET /api/infrastructure/categories", "FAIL", 
                                    f"Missing expected categories: {missing}")
                else:
                    self.log_test("GET /api/infrastructure/categories", "FAIL", "Invalid response format")
            else:
                self.log_test("GET /api/infrastructure/categories", "FAIL", f"HTTP {response.status_code}")
        except Exception as e:
            self.log_test("GET /api/infrastructure/categories", "ERROR", str(e))
    
    def test_studios_endpoint(self):
        """Test GET /api/studios"""
        print("\n=== Testing Studios Endpoint ===")
        
        try:
            response = self.session.get(f"{self.base_url}/studios")
            if response.status_code == 200:
                data = response.json()
                if len(data) == 4:
                    # Check for expected studios
                    studio_names = [studio['name'] for studio in data]
                    expected_names = ['Estúdio A - Grande', 'Estúdio B - Médio', 'Estúdio C - Compacto', 'Estúdio Externo - Jardim']
                    
                    # Verify structure
                    sample_studio = data[0]
                    required_fields = ['name', 'daily_rate', 'location']
                    missing_fields = [field for field in required_fields if field not in sample_studio]
                    
                    if not missing_fields:
                        found_names = set(studio_names)
                        expected_set = set(expected_names)
                        if expected_set.issubset(found_names):
                            self.log_test("GET /api/studios", "PASS", f"Returns 4 studios with correct structure and names")
                        else:
                            missing = expected_set - found_names
                            self.log_test("GET /api/studios", "FAIL", f"Missing expected studios: {missing}")
                    else:
                        self.log_test("GET /api/studios", "FAIL", f"Missing fields: {missing_fields}")
                else:
                    self.log_test("GET /api/studios", "FAIL", f"Expected 4 studios, got {len(data)}")
            else:
                self.log_test("GET /api/studios", "FAIL", f"HTTP {response.status_code}: {response.text}")
        except Exception as e:
            self.log_test("GET /api/studios", "ERROR", str(e))
    
    def test_fotografia_endpoint(self):
        """Test GET /api/fotografia"""
        print("\n=== Testing Fotografia Endpoint ===")
        
        try:
            response = self.session.get(f"{self.base_url}/fotografia")
            if response.status_code == 200:
                data = response.json()
                if len(data) > 0:
                    # Check for expected equipment types
                    equipment_names = [item['name'].lower() for item in data]
                    has_cameras = any('camera' in name or 'canon' in name for name in equipment_names)
                    has_lenses = any('lente' in name or 'lens' in name for name in equipment_names)
                    has_tripods = any('tripé' in name or 'tripod' in name for name in equipment_names)
                    
                    if has_cameras and has_lenses and has_tripods:
                        self.log_test("GET /api/fotografia", "PASS", f"Returns {len(data)} photography items including cameras, lenses, and tripods")
                    else:
                        missing = []
                        if not has_cameras: missing.append("cameras")
                        if not has_lenses: missing.append("lenses")
                        if not has_tripods: missing.append("tripods")
                        self.log_test("GET /api/fotografia", "FAIL", f"Missing equipment types: {missing}")
                else:
                    self.log_test("GET /api/fotografia", "FAIL", "No photography equipment returned")
            else:
                self.log_test("GET /api/fotografia", "FAIL", f"HTTP {response.status_code}: {response.text}")
        except Exception as e:
            self.log_test("GET /api/fotografia", "ERROR", str(e))
    
    def test_iluminacao_endpoint(self):
        """Test GET /api/iluminacao"""
        print("\n=== Testing Iluminacao Endpoint ===")
        
        try:
            response = self.session.get(f"{self.base_url}/iluminacao")
            if response.status_code == 200:
                data = response.json()
                if len(data) > 0:
                    # Check for specific expected items
                    equipment_names = [item['name'] for item in data]
                    expected_items = ['Flash Godox AD600', 'Rádio de flash', 'Balão chinês 80cm']
                    
                    found_items = []
                    for expected in expected_items:
                        if any(expected.lower() in name.lower() for name in equipment_names):
                            found_items.append(expected)
                    
                    if len(found_items) == len(expected_items):
                        self.log_test("GET /api/iluminacao", "PASS", f"Returns {len(data)} lighting items including Flash Godox, Rádio de flash, Balão chinês")
                    else:
                        missing = set(expected_items) - set(found_items)
                        self.log_test("GET /api/iluminacao", "FAIL", f"Missing expected items: {missing}")
                else:
                    self.log_test("GET /api/iluminacao", "FAIL", "No lighting equipment returned")
            else:
                self.log_test("GET /api/iluminacao", "FAIL", f"HTTP {response.status_code}: {response.text}")
        except Exception as e:
            self.log_test("GET /api/iluminacao", "ERROR", str(e))
    
    def test_services_endpoint(self):
        """Test GET /api/services"""
        print("\n=== Testing Services Endpoint ===")
        
        try:
            response = self.session.get(f"{self.base_url}/services")
            if response.status_code == 200:
                data = response.json()
                if len(data) > 0:
                    self.log_test("GET /api/services", "PASS", f"Returns {len(data)} services")
                else:
                    self.log_test("GET /api/services", "FAIL", "No services returned")
            else:
                self.log_test("GET /api/services", "FAIL", f"HTTP {response.status_code}: {response.text}")
        except Exception as e:
            self.log_test("GET /api/services", "ERROR", str(e))
    
    def test_crew_endpoint(self):
        """Test GET /api/crew"""
        print("\n=== Testing Crew Endpoint ===")
        
        try:
            response = self.session.get(f"{self.base_url}/crew")
            if response.status_code == 200:
                data = response.json()
                if len(data) > 0:
                    self.log_test("GET /api/crew", "PASS", f"Returns {len(data)} crew members")
                else:
                    self.log_test("GET /api/crew", "FAIL", "No crew members returned")
            else:
                self.log_test("GET /api/crew", "FAIL", f"HTTP {response.status_code}: {response.text}")
        except Exception as e:
            self.log_test("GET /api/crew", "ERROR", str(e))
    
    def test_projects_endpoints(self):
        """Test Projects CRUD endpoints"""
        print("\n=== Testing Projects Endpoints ===")
        
        # Test POST /api/projects
        test_project = {
            "name": "Projeto Teste API",
            "client_name": "Cliente Teste API",
            "selected_items": [],
            "total_cost": 1500.00,
            "status": "Rascunho"
        }
        
        try:
            response = self.session.post(f"{self.base_url}/projects", json=test_project)
            if response.status_code == 200:
                data = response.json()
                if '_id' in data and data['name'] == test_project['name']:
                    self.created_project_id = data['_id']
                    self.log_test("POST /api/projects", "PASS", f"Project created successfully with ID: {self.created_project_id}")
                else:
                    self.log_test("POST /api/projects", "FAIL", "Project created but response format incorrect")
            else:
                self.log_test("POST /api/projects", "FAIL", f"HTTP {response.status_code}: {response.text}")
        except Exception as e:
            self.log_test("POST /api/projects", "ERROR", str(e))
        
        # Test GET /api/projects
        try:
            response = self.session.get(f"{self.base_url}/projects")
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list):
                    self.log_test("GET /api/projects", "PASS", f"Returns {len(data)} projects")
                else:
                    self.log_test("GET /api/projects", "FAIL", "Response is not a list")
            else:
                self.log_test("GET /api/projects", "FAIL", f"HTTP {response.status_code}: {response.text}")
        except Exception as e:
            self.log_test("GET /api/projects", "ERROR", str(e))
        
        # Test GET /api/projects/{id}
        if self.created_project_id:
            try:
                response = self.session.get(f"{self.base_url}/projects/{self.created_project_id}")
                if response.status_code == 200:
                    data = response.json()
                    if data['_id'] == self.created_project_id and data['name'] == test_project['name']:
                        self.log_test("GET /api/projects/{id}", "PASS", f"Retrieved project by ID successfully")
                    else:
                        self.log_test("GET /api/projects/{id}", "FAIL", "Project data doesn't match")
                else:
                    self.log_test("GET /api/projects/{id}", "FAIL", f"HTTP {response.status_code}: {response.text}")
            except Exception as e:
                self.log_test("GET /api/projects/{id}", "ERROR", str(e))
        else:
            self.log_test("GET /api/projects/{id}", "SKIP", "No project ID available from creation test")
    
    def test_portuguese_characters(self):
        """Test that Portuguese characters are handled correctly"""
        print("\n=== Testing Portuguese Character Support ===")
        
        try:
            response = self.session.get(f"{self.base_url}/consumables")
            if response.status_code == 200:
                data = response.json()
                # Look for items with Portuguese characters
                portuguese_chars = ['ç', 'ã', 'é', 'ê', 'í', 'ó', 'ô', 'ú', 'á', 'à']
                items_with_portuguese = []
                
                for item in data:
                    item_text = f"{item['name']} {item['description']}".lower()
                    if any(char in item_text for char in portuguese_chars):
                        items_with_portuguese.append(item['name'])
                
                if items_with_portuguese:
                    self.log_test("Portuguese Characters", "PASS", f"Found {len(items_with_portuguese)} items with Portuguese characters")
                else:
                    self.log_test("Portuguese Characters", "FAIL", "No Portuguese characters found in data")
            else:
                self.log_test("Portuguese Characters", "FAIL", f"HTTP {response.status_code}")
        except Exception as e:
            self.log_test("Portuguese Characters", "ERROR", str(e))
    
    def run_all_tests(self):
        """Run all API tests"""
        print(f"Starting API tests for: {self.base_url}")
        print("=" * 60)
        
        self.test_consumables_endpoint()
        self.test_consumables_categories()
        self.test_infrastructure_endpoint()
        self.test_infrastructure_categories()
        self.test_studios_endpoint()
        self.test_fotografia_endpoint()
        self.test_iluminacao_endpoint()
        self.test_services_endpoint()
        self.test_crew_endpoint()
        self.test_projects_endpoints()
        self.test_portuguese_characters()
        
        # Summary
        print("\n" + "=" * 60)
        print("TEST SUMMARY")
        print("=" * 60)
        
        passed = len([r for r in self.test_results if r['status'] == 'PASS'])
        failed = len([r for r in self.test_results if r['status'] == 'FAIL'])
        errors = len([r for r in self.test_results if r['status'] == 'ERROR'])
        skipped = len([r for r in self.test_results if r['status'] == 'SKIP'])
        
        print(f"PASSED: {passed}")
        print(f"FAILED: {failed}")
        print(f"ERRORS: {errors}")
        print(f"SKIPPED: {skipped}")
        print(f"TOTAL: {len(self.test_results)}")
        
        if failed > 0 or errors > 0:
            print("\nFAILED/ERROR TESTS:")
            for result in self.test_results:
                if result['status'] in ['FAIL', 'ERROR']:
                    print(f"  - {result['endpoint']}: {result['message']}")
        
        return passed, failed, errors, skipped

if __name__ == "__main__":
    tester = APITester(BACKEND_URL)
    passed, failed, errors, skipped = tester.run_all_tests()
    
    # Exit with error code if tests failed
    if failed > 0 or errors > 0:
        sys.exit(1)
    else:
        sys.exit(0)