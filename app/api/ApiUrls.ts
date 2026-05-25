export class ApiUrls {
    // Carriers
    public static CARRIER_ALL_URL: string = '/api/carriers';
    public static CARRIER_OVERVIEW_URL: string = this.CARRIER_ALL_URL + '/:carrierId/overview';
    public static CARRIER_GET_OR_CREATE_URL: string = this.CARRIER_ALL_URL + '/create-carrier';
    public static CARRIER_MULTI_DECODE_VIN: string = this.CARRIER_ALL_URL + '/multi-decode-vin';
    public static SPEED_CAMERA_URL: string = '/api/speedcameras';
    // HOS Compliance
    public static HOS_COMPLIANCE_URL: string = '/api/HOSCompliance/:usdot';
    public static HOS_COMPLIANCE_INSPECTION_URL: string = '/api/HOSCompliance/inspection/:reportNumber';
}
