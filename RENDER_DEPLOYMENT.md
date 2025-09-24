# Render.com Deployment Instructions

## Overview
This application is configured for deployment on Render.com with persistent SQLite database storage.

## Deployment Steps

### 1. Create a New Web Service on Render

1. Go to [Render Dashboard](https://dashboard.render.com)
2. Click "New +" → "Web Service"
3. Connect your GitHub repository
4. Configure the service:
   - **Name**: `tahsilat-raporu` (or your preferred name)
   - **Region**: Oregon (or preferred)
   - **Branch**: `main` (or your deployment branch)
   - **Runtime**: Node
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`

### 2. Configure Environment Variables

In the Render dashboard, add these environment variables:

| Variable | Value | Description |
|----------|-------|-------------|
| `NODE_ENV` | `production` | Sets the application to production mode |
| `DB_PATH` | `/opt/render/project/src/data/tahsilat_data.db` | Path to SQLite database on persistent disk |

### 3. Add Persistent Disk

1. In your service settings, go to "Disks"
2. Click "Add Disk"
3. Configure:
   - **Name**: `tahsilat-data`
   - **Mount Path**: `/opt/render/project/src/data`
   - **Size**: `1 GB` (adjust as needed)

### 4. Deploy

1. Click "Deploy Latest Commit" or push to your configured branch
2. Wait for deployment to complete
3. Your application will be available at `https://tahsilat-raporu.onrender.com` (or your chosen name)

## Database Initialization

The application automatically handles database initialization:

1. **First deployment**: Creates a new empty database with proper schema
2. **Subsequent deployments**: Preserves existing data on the persistent disk
3. **Local database migration**: If you have a local `tahsilat_data.db`, it will be copied to the persistent storage during first deployment

## Configuration Files

- `.render.yaml`: Infrastructure as Code configuration (alternative to manual setup)
- `scripts/init-render-db.js`: Database initialization script for persistent storage
- Updated API files: All database connections now use `process.env.DB_PATH` environment variable

## Manual Setup Alternative

Instead of the dashboard, you can use the included `.render.yaml` file for Infrastructure as Code deployment:

1. Push the repository with `.render.yaml` to GitHub
2. In Render dashboard, select "Deploy from YAML"
3. The configuration will be automatically applied

## Monitoring

- **Logs**: Available in Render dashboard under "Logs" tab
- **Database**: SQLite database persists across deployments in `/opt/render/project/src/data/`
- **Health checks**: Application includes built-in health endpoints

## Important Notes

- SQLite database is persistent across deployments when using the persistent disk
- Free tier includes 750 hours/month (sufficient for most use cases)
- Automatic SSL certificates are provided
- Application sleeps after 15 minutes of inactivity on free tier (paid plans have no sleep)

## Troubleshooting

1. **Database not found**: Check that `DB_PATH` environment variable is correctly set
2. **Import errors**: Ensure file upload limits are appropriate for your data size
3. **Performance**: Consider upgrading to paid plan for production workloads

## Local Development

For local development, continue using:
```bash
npm run dev
```

The application will use the local `tahsilat_data.db` file when `DB_PATH` environment variable is not set.