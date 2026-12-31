/**
 * A connection to an external service
 */
export type ExternalTarget = {
  /**
   * A unique identifier for this connection
   */
  connectionId: string;

  /**
   * Type of external service this instance connects to
   */
  serviceType: ExternalService;
};

/**
 * Types of currently supported external services
 */
export enum ExternalService {
  Airtable = "Airtable",
  GoogleDocs = "GoogleDocs",
  Notion = "Notion",
}