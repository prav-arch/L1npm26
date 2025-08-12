import { createClient, ClickHouseClient } from '@clickhouse/client';

class ClickHouseDB {
  private client: ClickHouseClient;
  private isConnected: boolean = false;

  constructor() {
    // ClickHouse client configuration
    this.client = createClient({
      host: process.env.CLICKHOUSE_HOST || 'http://localhost:8123',
      username: process.env.CLICKHOUSE_USER || 'default',
      password: process.env.CLICKHOUSE_PASSWORD || '',
      database: process.env.CLICKHOUSE_DATABASE || 'l1_anomaly_detection',
    });
  }

  async testConnection(): Promise<boolean> {
    try {
      await this.client.query({
        query: 'SELECT 1',
      });
      this.isConnected = true;
      return true;
    } catch (error) {
      console.log('ClickHouse connection failed, using fallback storage');
      this.isConnected = false;
      return false;
    }
  }

  async query(sql: string, params: any[] = []): Promise<any> {
    if (!this.isConnected && !(await this.testConnection())) {
      throw new Error('ClickHouse not available');
    }
    
    try {
      const result = await this.client.query({
        query: sql,
        query_params: params,
      });
      return await result.json();
    } catch (error) {
      console.error('ClickHouse Query Error:', error);
      throw error;
    }
  }

  async insert(table: string, data: any[]): Promise<void> {
    if (!this.isConnected && !(await this.testConnection())) {
      throw new Error('ClickHouse not available');
    }

    try {
      await this.client.insert({
        table,
        values: data,
        format: 'JSONEachRow',
      });
    } catch (error) {
      console.error('ClickHouse Insert Error:', error);
      throw error;
    }
  }

  async command(sql: string): Promise<void> {
    if (!this.isConnected && !(await this.testConnection())) {
      throw new Error('ClickHouse not available');
    }

    try {
      await this.client.command({ query: sql });
    } catch (error) {
      console.error('ClickHouse Command Error:', error);
      throw error;
    }
  }

  getClient(): ClickHouseClient {
    return this.client;
  }

  isAvailable(): boolean {
    return this.isConnected;
  }
}

export const clickhouse = new ClickHouseDB();
export default clickhouse;