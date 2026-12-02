variable "aws_region" {
  type    = string
  default = "us-east-1"
}

variable "project_name" {
  type    = string
  default = "queque"
}

variable "vpc_id" {
  type        = string
  description = "VPC de la cuenta/lab donde vive la EC2"
}

variable "ssh_cidr" {
  type        = string
  description = "Tu IP publica/32 para SSH"
  default     = "0.0.0.0/0"
}

variable "jenkins_cidr" {
  type        = string
  description = "Tu IP publica/32 para Jenkins"
  default     = "0.0.0.0/0"
}
