# IaC mínimo — Queque / Nextword

Infraestructura como código para la EC2 del proyecto integrador.

## Qué define

`main.tf` crea (o documenta) en AWS:

- Security Group con **solo** los puertos permitidos por la rúbrica:
  - `22` SSH (restringe a tu IP)
  - `80` HTTP
  - `443` HTTPS
  - `8080` Jenkins (restringe a tu IP)
- **No** abre `8000`, `5173` ni puertos de contenedores.
- Tags del proyecto.

## Uso

```bash
cd infra
cp terraform.tfvars.example terraform.tfvars   # ajusta IP y nombre
terraform init
terraform plan
terraform apply
```

En labs de Vocareum a veces no puedes crear SG con Terraform. En ese caso:

1. Crea la EC2 a mano en la consola.
2. Aplica las mismas reglas del Security Group descritas en `main.tf`.
3. Usa este directorio como evidencia de IaC + el `docker-compose` + Nginx.

## Después de la EC2

1. Instala Docker, git y Jenkins.
2. Copia `deploy/nginx/queque.conf` al host y activa Certbot + DuckDNS.
3. Configura los 4 pipelines de Jenkins apuntando a este repo.
