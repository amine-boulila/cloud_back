#!/bin/bash

# EC2 User Data Script - Product CRUD Backend with PM2
# Updates system, installs Node.js & PM2, deploys and runs the app
# Database: Uses external RDS instance

# Update system
yum update -y

# Install Node.js 20
curl -fsSL https://rpm.nodesource.com/setup_20.x | bash -
yum install -y nodejs git

# Install PM2 globally
npm install -g pm2

# Clone your app (UPDATE THIS LINE WITH YOUR REPO)
cd /home/ec2-user
git clone https://github.com/amine-boulila/cloud_back app
cd app

# Fix ownership (user data runs as root)
chown -R ec2-user:ec2-user /home/ec2-user/app

# Create .env file (UPDATE RDS ENDPOINT AND CREDENTIALS)
cat > .env <<EOF
NODE_ENV=production
PORT=5000
DB_HOST=mon-projet-db.c2hcp18opsmx.us-east-1.rds.amazonaws.com
DB_PORT=5432
DB_NAME=project
DB_USER=admin1
DB_PASSWORD=adminadmin
FRONTEND_URL=http://alb-32839298.us-east-1.elb.amazonaws.com
EOF

# Install dependencies
npm install --production

# NOTE: Run 'npm run db:setup' manually ONCE from your local machine or one EC2 instance
# Don't run it here to avoid duplicate sample data across multiple instances

# Start the app with PM2 as ec2-user
sudo -u ec2-user bash << 'EOSU'
cd /home/ec2-user/app
pm2 start src/server.js --name product-api
pm2 startup systemd -u ec2-user --hp /home/ec2-user
pm2 save
EOSU

# Configure PM2 startup (run the output command from pm2 startup)
env PATH=$PATH:/usr/bin pm2 startup systemd -u ec2-user --hp /home/ec2-user

echo "Setup complete! App running with PM2 on port 5000"
